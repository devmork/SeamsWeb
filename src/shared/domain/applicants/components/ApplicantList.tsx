import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, X, Search, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { Applicant } from '@/shared/domain/applicants/applicant.type';
import {
  approveApplication,
  rejectApplication,
  getAllApplications,
} from '@/shared/domain/applicants/services/ApplicantService';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { statusOptions } from '@/config/filter';
import {
  activeProgramsQuery,
  activeYearLevelsQuery,
  toProgramOption,
  toYearLevelOption,
  withSavedOptions,
} from '@/features/super-admin/programs-year-levels';

function getFullName(s: Applicant) {
  return [s.firstName, s.middleName, s.lastName, s.suffix]
    .filter(Boolean)
    .join(' ');
}

type BulkAction = 'approve' | 'reject' | null;

export default function ApplicantList() {
  const [students, setStudents] = useState<Applicant[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actioningId, setActioningId] = useState<number | null>(null);
  const [filterProgram, setFilterProgram] = useState('all');
  const [filterYear, setFilterYear] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const { data: programs = [] } = useQuery(activeProgramsQuery);
  const { data: yearLevels = [] } = useQuery(activeYearLevelsQuery);

  // Deactivated values still on loaded applicants stay filterable.
  const programFilterOptions = withSavedOptions(
    programs.map(toProgramOption),
    students.map((s) => ({ id: s.programId, name: s.course })),
  );
  const yearLevelFilterOptions = withSavedOptions(
    yearLevels.map(toYearLevelOption),
    students.map((s) => ({ id: s.yearLevelId, name: s.yearLevel })),
  );

  // ── Bulk selection state ─────────────────────────────────────────────
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkAction, setBulkAction] = useState<BulkAction>(null);
  const isBulkProcessing = bulkAction !== null;

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getAllApplications();
      setStudents(data); // Load ALL applications, not just pending
      setSelectedIds(new Set());
    } catch (err) {
      console.error(err);
      setError('Failed to load applications. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    const matchesSearch =
      getFullName(s).toLowerCase().includes(q) ||
      s.schoolStudentId.toLowerCase().includes(q) ||
      s.course.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q);

    const matchesProgram =
      filterProgram === 'all' || String(s.programId) === filterProgram;
    const matchesYear =
      filterYear === 'all' || String(s.yearLevelId) === filterYear;
    const matchesStatus =
      filterStatus === 'all' || s.status.toString() === filterStatus;

    return matchesSearch && matchesProgram && matchesYear && matchesStatus;
  });

  // ── Selection helpers ────────────────────────────────────────────────
  const visibleIds = useMemo(
    () => filtered.map((s) => s.applicationId),
    [filtered],
  );

  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
  const someVisibleSelected =
    visibleIds.some((id) => selectedIds.has(id)) && !allVisibleSelected;

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        visibleIds.forEach((id) => next.delete(id));
      } else {
        visibleIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  // ── Single-row actions ───────────────────────────────────────────────
  const handleApprove = async (applicant: Applicant) => {
    setActioningId(applicant.applicationId);
    try {
      await approveApplication(applicant.applicationId);
      toast.success('Student Approved', {
        description: `${getFullName(applicant)} can now log in to the system.`,
      });
      // Update status locally instead of removing
      setStudents((prev) =>
        prev.map((x) =>
          x.applicationId === applicant.applicationId ? { ...x, status: 2 } : x,
        ),
      );
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(applicant.applicationId);
        return next;
      });
    } catch (err) {
      console.error(err);
      toast.error('Something went wrong', {
        description: `Could not approve ${getFullName(applicant)}. Please try again.`,
      });
    } finally {
      setActioningId(null);
    }
  };

  const handleReject = async (applicant: Applicant) => {
    setActioningId(applicant.applicationId);
    try {
      await rejectApplication(applicant.applicationId);
      toast.error('Registration Rejected', {
        description: `${getFullName(applicant)}'s application has been rejected.`,
      });
      // Update status locally instead of removing
      setStudents((prev) =>
        prev.map((x) =>
          x.applicationId === applicant.applicationId ? { ...x, status: 3 } : x,
        ),
      );
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(applicant.applicationId);
        return next;
      });
    } catch (err) {
      console.error(err);
      toast.error('Something went wrong', {
        description: `Could not reject ${getFullName(applicant)}. Please try again.`,
      });
    } finally {
      setActioningId(null);
    }
  };

  // ── Bulk actions ─────────────────────────────────────────────────────
  const runBulkAction = async (
    action: Exclude<BulkAction, null>,
    api: (id: number) => Promise<void>,
  ) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    setBulkAction(action);

    const results = await Promise.allSettled(ids.map((id) => api(id)));

    const succeededIds: number[] = [];
    const failedIds: number[] = [];
    results.forEach((res, i) => {
      if (res.status === 'fulfilled') succeededIds.push(ids[i]);
      else failedIds.push(ids[i]);
    });

    const succeeded = succeededIds.length;
    const failed = failedIds.length;

    // Update status for succeeded applications instead of removing
    if (succeededIds.length > 0) {
      const newStatus = action === 'approve' ? 2 : 3;
      setStudents((prev) =>
        prev.map((s) =>
          succeededIds.includes(s.applicationId)
            ? { ...s, status: newStatus }
            : s,
        ),
      );
    }

    // Keep only failed selections so admin can retry
    setSelectedIds(new Set(failedIds));

    const noun = action === 'approve' ? 'approved' : 'rejected';
    const pastTense = action === 'approve' ? 'Approved' : 'Rejected';

    if (failed === 0) {
      toast.success(`${succeeded} ${noun}`);
    } else if (succeeded === 0) {
      toast.error(`0 ${noun}`, {
        description: `All ${failed} request${failed !== 1 ? 's' : ''} failed. Please try again.`,
      });
    } else {
      toast.warning(`${succeeded} ${noun}, ${failed} failed`, {
        description: `The remaining ${failed} still selected — retry when ready.`,
      });
    }

    setBulkAction(null);
    void pastTense;
  };

  const handleBulkApprove = () => runBulkAction('approve', approveApplication);
  const handleBulkReject = () => runBulkAction('reject', rejectApplication);

  const selectedCount = selectedIds.size;

  // Dynamic footer label based on selected filter
  const getStatusLabel = () => {
    if (filterStatus === '1') return 'pending application';
    if (filterStatus === '2') return 'approved application';
    if (filterStatus === '3') return 'rejected application';
    return 'application';
  };
  const statusLabel = getStatusLabel();

  return (
    <div className="flex-1 min-w-0">
      {/* Table Card */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60"
              />
              <Input
                placeholder="Search by name, ID, program..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-3 w-full lg:w-auto">
              {/* All Programs Filter */}
              <Select value={filterProgram} onValueChange={(v) => setFilterProgram(v ?? 'all')}>
                <SelectTrigger className="w-full sm:w-42.5">
                  <SelectValue placeholder="All Programs" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Programs</SelectItem>
                  {programFilterOptions.map(({ id, name }) => (
                    <SelectItem key={id} value={String(id)}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* All Year Levels Filter */}
              <Select value={filterYear} onValueChange={(v) => setFilterYear(v ?? 'all')}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="All Year Levels" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Year Levels</SelectItem>
                  {yearLevelFilterOptions.map(({ id, name }) => (
                    <SelectItem key={id} value={String(id)}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* All Status Filter */}
              <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v ?? 'all')}>
                <SelectTrigger className="w-full sm:w-37.5">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {statusOptions.map((status) => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <Separator />

        {/* Bulk action bar */}
        {selectedCount > 0 && !isLoading && !error && (
          <div className="flex items-center justify-between gap-3 px-6 py-3 bg-muted border-b border-primary/40">
            <div className="flex items-center gap-3 text-sm">
              <span className="font-medium text-primary">
                {selectedCount} selected
              </span>
              <button
                type="button"
                onClick={clearSelection}
                disabled={isBulkProcessing}
                className="text-xs text-muted-foreground hover:text-foreground/70 underline underline-offset-2 disabled:opacity-50"
              >
                Clear
              </button>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={isBulkProcessing}
                onClick={handleBulkReject}
                className="h-8 px-3 border-destructive/30 text-destructive hover:bg-destructive/10 hover:border-destructive hover:text-destructive flex items-center gap-1.5"
              >
                {bulkAction === 'reject' ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <X size={13} />
                )}
                Reject Selected
              </Button>
              <Button
                size="sm"
                disabled={isBulkProcessing}
                onClick={handleBulkApprove}
                className="h-8 px-3 bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-1.5"
              >
                {bulkAction === 'approve' ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Check size={13} />
                )}
                Approve Selected
              </Button>
            </div>
          </div>
        )}

        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <Loader2 size={28} className="text-muted-foreground/60 animate-spin mb-3" />
              <p className="text-sm text-muted-foreground">Loading applications…</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <p className="text-sm text-destructive mb-3">{error}</p>
              <Button variant="outline" size="sm" onClick={loadApplications}>
                Try again
              </Button>
            </div>
          ) : students.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Check size={30} className="text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">
                All caught up!
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                There are no student applications to review at this time.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <Search size={36} className="text-muted-foreground/60 mb-3" />
              <p className="text-muted-foreground">
                No applications match your search.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted hover:bg-muted">
                  <TableHead className="pl-6 w-12">
                    <Checkbox
                      checked={allVisibleSelected}
                      indeterminate={!allVisibleSelected && someVisibleSelected}
                      onCheckedChange={toggleSelectAll}
                      disabled={isBulkProcessing}
                      aria-label="Select all visible applicants"
                    />
                  </TableHead>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead>School ID</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Year Level</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((student, index) => {
                  const isActioning = actioningId === student.applicationId;
                  const isSelected = selectedIds.has(student.applicationId);
                  return (
                    <TableRow
                      key={student.applicationId}
                      className="group"
                      aria-selected={isSelected || undefined}
                    >
                      {/* Checkbox */}
                      <TableCell className="pl-6">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() =>
                            toggleSelect(student.applicationId)
                          }
                          disabled={isBulkProcessing}
                          aria-label={`Select ${getFullName(student)}`}
                        />
                      </TableCell>

                      {/* Row # */}
                      <TableCell className="text-muted-foreground/60 text-xs">
                        {index + 1}
                      </TableCell>

                      {/* Student Name */}
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="font-medium text-foreground whitespace-nowrap">
                            {getFullName(student)}
                          </span>
                        </div>
                      </TableCell>

                      {/* Student ID */}
                      <TableCell>
                        <span className="font-mono text-sm text-foreground/70 bg-muted px-2 py-0.5 rounded">
                          {student.schoolStudentId}
                        </span>
                      </TableCell>

                      {/* Program */}
                      <TableCell className="text-foreground/70 max-w-45">
                        <span className="truncate block">{student.course}</span>
                      </TableCell>

                      {/* Year Level */}
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="text-xs whitespace-nowrap"
                        >
                          {student.yearLevel}
                        </Badge>
                      </TableCell>

                      {/* Email */}
                      <TableCell className="text-muted-foreground text-xs max-w-45">
                        <span className="truncate block">{student.email}</span>
                      </TableCell>

                      {/* Status */}
                      <TableCell>
                        <Badge
                          variant={
                            student.status === 1
                              ? 'warning'
                              : student.status === 2
                                ? 'success'
                                : 'danger'
                          }
                        >
                          {student.status === 1 && 'Pending'}
                          {student.status === 2 && 'Approved'}
                          {student.status === 3 && 'Rejected'}
                        </Badge>
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="pr-6 text-center">
                        {student.status === 1 ? (
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isActioning || isBulkProcessing}
                              onClick={() => handleReject(student)}
                              className="h-8 px-3 border-destructive/30 text-destructive hover:bg-destructive/10 hover:border-destructive hover:text-destructive flex items-center gap-1.5"
                            >
                              <X size={13} />
                              Reject
                            </Button>
                            <Button
                              size="sm"
                              disabled={isActioning || isBulkProcessing}
                              onClick={() => handleApprove(student)}
                              className="h-8 px-3 flex items-center gap-1.5"
                            >
                              {isActioning ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Check size={13} />
                              )}
                              Approve
                            </Button>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/60 text-sm font-medium">
                            —
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}

          {/* Footer count */}
          {!isLoading && !error && filtered.length > 0 && (
            <div className="px-6 py-3 border-t border-border text-xs text-muted-foreground/60 text-right">
              Showing {filtered.length} of {students.length} {statusLabel}
              {students.length !== 1 ? 's' : ''}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
