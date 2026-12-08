import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Users, Eye, Ban, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ResponsiveTable } from '@/shared/components/ResponsiveTable';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Student } from '@/shared/domain/students';
import {
  activeProgramsQuery,
  activeYearLevelsQuery,
  toProgramOption,
  toYearLevelOption,
  withSavedOptions,
} from '@/features/super-admin/programs-year-levels';
import {
  StudentDeactivateDialog,
  StudentDetailDialog,
  studentService,
} from '@/shared/domain/students';

function getFullName(student: Student) {
  return [
    student.firstName,
    student.middleName,
    student.lastName,
    student.suffix,
  ]
    .filter(Boolean)
    .join(' ');
}

function getInitials(student: Student) {
  return [student.firstName?.[0], student.lastName?.[0]]
    .filter(Boolean)
    .join('')
    .toUpperCase();
}

export default function StudentList() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterProgram, setFilterProgram] = useState('all');
  const [filterYear, setFilterYear] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // Detail dialog state
  const [detailDialog, setDetailDialog] = useState<{
    open: boolean;
    student: Student | null;
  }>({ open: false, student: null });

  // Deactivate dialog state
  const [deactivateDialog, setDeactivateDialog] = useState<{
    open: boolean;
    student: Student | null;
  }>({ open: false, student: null });

  const [isProcessing, setIsProcessing] = useState(false);

  const { data: programs = [] } = useQuery(activeProgramsQuery);
  const { data: yearLevels = [] } = useQuery(activeYearLevelsQuery);

  useEffect(() => {
    loadStudents();
  }, []);

  // Deactivated values still on loaded students stay filterable.
  const programFilterOptions = withSavedOptions(
    programs.map(toProgramOption),
    students.flatMap((s) =>
      s.programId != null ? [{ id: s.programId, name: s.course }] : [],
    ),
  );
  const yearLevelFilterOptions = withSavedOptions(
    yearLevels.map(toYearLevelOption),
    students.flatMap((s) =>
      s.yearLevelId != null ? [{ id: s.yearLevelId, name: s.yearLevel }] : [],
    ),
  );

  const loadStudents = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await studentService.getAllActiveStudents();
      setStudents(data);
    } catch {
      setError('Failed to load students. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    const matchesSearch =
      getFullName(s).toLowerCase().includes(q) ||
      (s.schoolStudentId ?? '').toLowerCase().includes(q) ||
      (s.course ?? '').toLowerCase().includes(q) ||
      (s.email ?? '').toLowerCase().includes(q);

    const matchesProgram =
      filterProgram === 'all' || String(s.programId) === filterProgram;
    const matchesYear =
      filterYear === 'all' || String(s.yearLevelId) === filterYear;
    const matchesStatus =
      filterStatus === 'all' ||
      (filterStatus === '1' && s.status === 1) ||
      (filterStatus === '0' && s.status === 0);

    return matchesSearch && matchesProgram && matchesYear && matchesStatus;
  });

  return (
    <div className="flex-1 min-w-0">
      {/* Table Card */}
      <Card className="border border-border">
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative w-full xl:w-72 xl:shrink-0">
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
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-3 xl:flex xl:w-auto xl:shrink-0">
              {/* Program Filter */}
              <Select value={filterProgram} onValueChange={(v) => setFilterProgram(v ?? 'all')}>
                <SelectTrigger className="w-full xl:w-40">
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

              {/* Year Level Filter */}
              <Select value={filterYear} onValueChange={(v) => setFilterYear(v ?? 'all')}>
                <SelectTrigger className="w-full xl:w-40">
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

              {/* Status Filter */}
              <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v ?? 'all')}>
                <SelectTrigger className="w-full xl:w-40">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="1">Active</SelectItem>
                  <SelectItem value="0">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <Separator />

        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <Loader2 size={28} className="text-muted-foreground/60 animate-spin mb-3" />
              <p className="text-sm text-muted-foreground">Loading students…</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <p className="text-sm text-destructive mb-3">{error}</p>
              <Button variant="outline" size="sm" onClick={loadStudents}>
                Try again
              </Button>
            </div>
          ) : students.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Users size={30} className="text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">
                No Students Found
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                There are no approved students in the system yet. Students will
                appear here once they complete registration.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <Search size={36} className="text-muted-foreground/60 mb-3" />
              <p className="text-muted-foreground">No students match your search.</p>
            </div>
          ) : (
            <ResponsiveTable
              ariaLabel="Students"
              framed={false}
              items={filtered}
              rowKey={(student) => student.studentId}
              minWidth="960px"
              columns={[
                {
                  id: 'index',
                  header: '#',
                  mobileHidden: true,
                  className: 'text-xs text-muted-foreground/60',
                  cell: (_student, index) => index + 1,
                },
                {
                  id: 'student',
                  header: 'Student',
                  primary: true,
                  cell: (student) => (
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar className="shrink-0">
                        <AvatarFallback className="bg-muted text-muted-foreground">
                          {getInitials(student)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium break-words text-foreground">
                        {getFullName(student)}
                      </span>
                    </div>
                  ),
                },
                {
                  id: 'studentId',
                  header: 'Student ID',
                  cell: (student) => (
                    <span className="rounded bg-muted px-2 py-0.5 font-mono text-sm text-foreground/70">
                      {student.schoolStudentId}
                    </span>
                  ),
                },
                {
                  id: 'program',
                  header: 'Program',
                  className: 'max-w-45 text-foreground/70',
                  cell: (student) => (
                    <span className="block truncate">{student.course}</span>
                  ),
                },
                {
                  id: 'yearLevel',
                  header: 'Year Level',
                  cell: (student) => (
                    <Badge variant="outline" className="text-xs whitespace-nowrap">
                      {student.yearLevel}
                    </Badge>
                  ),
                },
                {
                  id: 'email',
                  header: 'Email',
                  className: 'max-w-45 text-foreground/70',
                  cell: (student) => (
                    <span className="block truncate">{student.email}</span>
                  ),
                },
              ]}
              actions={(student) => (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDetailDialog({ open: true, student })}
                    className="flex h-8 items-center gap-1.5 border-primary/30 px-3 text-primary hover:border-primary hover:bg-muted hover:text-foreground">
                    <Eye size={13} />
                    View
                  </Button>
                  {student.status === 1 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setDeactivateDialog({ open: true, student })
                      }
                      className="flex h-8 items-center gap-1.5 border-orange-500/30 px-3 text-orange-700 hover:border-orange-500 hover:bg-orange-50 hover:text-orange-700">
                      <Ban size={13} />
                      Deactivate
                    </Button>
                  )}
                </>
              )}
            />
          )}

          {/* Footer count */}
          {!isLoading && !error && filtered.length > 0 && (
            <div className="px-6 py-3 border-t border-border text-xs text-muted-foreground/60 text-right">
              Showing {filtered.length} of {students.length} student
              {students.length !== 1 ? 's' : ''}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <StudentDetailDialog
        open={detailDialog.open}
        student={detailDialog.student}
        onClose={() => setDetailDialog({ open: false, student: null })}
        onUpdated={loadStudents}
      />

      {/* Deactivate Dialog */}
      <StudentDeactivateDialog
        open={deactivateDialog.open}
        student={deactivateDialog.student}
        onClose={() => setDeactivateDialog({ open: false, student: null })}
        onDeactivate={loadStudents}
        isProcessing={isProcessing}
        setIsProcessing={setIsProcessing}
      />
    </div>
  );
}
