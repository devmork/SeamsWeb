import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox';
import { Label } from '@/components/ui/label';
import { ResponsiveTable } from '@/shared/components/ResponsiveTable';
import {
  TargetMultiSelect,
  fallbackLabel,
  optionLabel,
} from '@/shared/components/TargetMultiSelect';
import { getAllEvents } from '@/shared/domain/events/services/EventService';
import type { Event } from '@/shared/domain/events/event.type';
import {
  activeProgramsQuery,
  activeYearLevelsQuery,
  toProgramOption,
  toYearLevelOption,
  type PickerOption,
} from '@/features/super-admin/programs-year-levels';
import { errorMessage } from '@/lib/errorMessage';
import { useAuthStore } from '@/features/auth/Stores/AuthStore';
import { absenceReportService } from '../services/AbsenceReportService';
import { groupAbsenceRows } from '../absence-report-grouping';
import type { AbsenceReportRow } from '../absence-report.types';
import type { AbsenceReportExportSnapshot } from '../absence-report-export';
import AbsenceReportPreviewDialog from './AbsenceReportPreviewDialog';

/**
 * Active picker options merged by id with facet options (facets win on a
 * shared id, so deactivated values stay selectable), then sorted.
 */
function mergeOptionsById(
  active: PickerOption[],
  facetOptions: PickerOption[],
  compare: (a: PickerOption, b: PickerOption) => number,
): PickerOption[] {
  const byId = new Map(active.map((option) => [option.id, { ...option }]));
  for (const facet of facetOptions) {
    byId.set(facet.id, { ...facet });
  }
  return [...byId.values()].sort(compare);
}

/** Provenance label for a filter: selected option names, or the "All …" label when blank. */
function filterLabel(
  selectedIds: number[],
  options: PickerOption[],
  allLabel: string,
): string {
  if (selectedIds.length === 0) return allLabel;
  return selectedIds
    .map((id) => {
      const option = options.find((candidate) => candidate.id === id);
      if (!option) return fallbackLabel(id);
      return optionLabel(option);
    })
    .join(', ');
}

const ROSTER_COLUMNS = [
  {
    id: 'student-id',
    header: 'Student ID Number',
    cell: (row: AbsenceReportRow) => row.schoolStudentId,
  },
  {
    id: 'full-name',
    header: 'Full Name',
    primary: true,
    cell: (row: AbsenceReportRow) => (
      <span className="font-medium text-foreground">{row.fullName}</span>
    ),
  },
  {
    id: 'total-absences',
    header: 'Total Absences',
    className: 'tabular-nums',
    cell: (row: AbsenceReportRow) => row.totalAbsences,
  },
];

export default function AbsenceReportTab() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedProgramIds, setSelectedProgramIds] = useState<number[]>([]);
  const [selectedYearLevelIds, setSelectedYearLevelIds] = useState<number[]>([]);
  const [exportSnapshot, setExportSnapshot] =
    useState<AbsenceReportExportSnapshot | null>(null);
  const generatedByEmail = useAuthStore((state) => state.user?.email) ?? null;

  const { data: activePrograms = [] } = useQuery(activeProgramsQuery);
  const { data: activeYearLevels = [] } = useQuery(activeYearLevelsQuery);

  // Events are already department-scoped server-side for Department Admins.
  useEffect(() => {
    (async () => {
      try {
        setEvents(await getAllEvents());
      } catch {
        setEventsError('Unable to load events.');
      } finally {
        setLoadingEvents(false);
      }
    })();
  }, []);

  const eventId = selectedEventId ? Number(selectedEventId) : null;

  const selectedEvent =
    eventId != null ? (events.find((event) => event.eventId === eventId) ?? null) : null;

  const reportQuery = useQuery({
    queryKey: ['absence-report', eventId, selectedProgramIds, selectedYearLevelIds],
    queryFn: () =>
      absenceReportService.getAbsenceReport(
        eventId ?? 0,
        selectedProgramIds,
        selectedYearLevelIds,
      ),
    enabled: eventId != null && eventId > 0,
    // Keep previous rows/facets during a refetch so a selected deactivated
    // facet never flashes as a `#<id>` chip while options re-merge.
    placeholderData: keepPreviousData,
  });

  const report = reportQuery.data;

  const activeProgramOptions = useMemo(
    () => activePrograms.map(toProgramOption),
    [activePrograms],
  );
  const activeYearLevelOptions = useMemo(
    () => activeYearLevels.map(toYearLevelOption),
    [activeYearLevels],
  );

  const programOptions = useMemo(
    () =>
      mergeOptionsById(
        activeProgramOptions,
        (report?.programFacets ?? []).map(toProgramOption),
        (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      ),
    [activeProgramOptions, report],
  );
  const yearLevelOptions = useMemo(
    () =>
      mergeOptionsById(
        activeYearLevelOptions,
        (report?.yearLevelFacets ?? []).map(toYearLevelOption),
        (a, b) =>
          (a.sortOrder ?? Number.MAX_SAFE_INTEGER) -
            (b.sortOrder ?? Number.MAX_SAFE_INTEGER) ||
          a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      ),
    [activeYearLevelOptions, report],
  );

  const groups = useMemo(
    () => (report ? groupAbsenceRows(report.rows) : []),
    [report],
  );

  const handleEventChange = (value: string | null) => {
    setSelectedEventId(value ?? '');
    // Dependent selections belong to the previous Event's facets (ScanQR resets likewise).
    setSelectedProgramIds([]);
    setSelectedYearLevelIds([]);
  };

  const filtersDisabled = eventId == null;

  // While placeholder data from the previous selection is showing, Export
  // stays disabled so a snapshot can never freeze the stale report.
  const exportDisabled =
    !selectedEventId ||
    !report ||
    report.rows.length === 0 ||
    reportQuery.isPlaceholderData;

  // Freeze the already-fetched report (plus header labels and the generated
  // instant) at Export-click time: the preview and the PDF render this
  // snapshot only, with no additional report request.
  const handleExport = () => {
    if (!report || report.rows.length === 0) return;
    setExportSnapshot({
      departmentName: report.departmentName,
      eventTitle: report.eventTitle?.trim()
        ? report.eventTitle
        : (selectedEvent?.title ?? null),
      programFilterLabel: filterLabel(
        selectedProgramIds,
        programOptions,
        'All programs',
      ),
      yearLevelFilterLabel: filterLabel(
        selectedYearLevelIds,
        yearLevelOptions,
        'All year levels',
      ),
      groups,
      generatedAt: new Date(),
      generatedByEmail,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4 md:flex-nowrap">
        <div className="grid min-w-0 flex-1 basis-full gap-4 md:basis-0 md:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="absence-report-event">
              Event <span className="text-destructive">*</span>
            </Label>
            <Combobox
              items={events}
              value={selectedEvent}
              onValueChange={(value) =>
                handleEventChange(value ? String(value.eventId) : null)
              }
              itemToStringLabel={(event: Event) => event.title}
              isItemEqualToValue={(item: Event, value: Event) =>
                item.eventId === value.eventId
              }
              disabled={loadingEvents}
            >
              <ComboboxInput
                id="absence-report-event"
                className="w-full"
                placeholder={loadingEvents ? 'Loading events…' : 'Choose an event'}
                disabled={loadingEvents}
              />
              <ComboboxContent>
                <ComboboxEmpty>No events found.</ComboboxEmpty>
                <ComboboxList>
                  {(event: Event) => (
                    <ComboboxItem key={event.eventId} value={event}>
                      {event.title}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </div>

          <TargetMultiSelect
            id="absence-report-programs"
            label="Programs"
            placeholder="All programs"
            options={programOptions}
            activeOptions={activeProgramOptions}
            selected={selectedProgramIds}
            onChange={setSelectedProgramIds}
            disabled={filtersDisabled}
          />
          <TargetMultiSelect
            id="absence-report-years"
            label="Year Levels"
            placeholder="All year levels"
            options={yearLevelOptions}
            activeOptions={activeYearLevelOptions}
            selected={selectedYearLevelIds}
            onChange={setSelectedYearLevelIds}
            disabled={filtersDisabled}
          />
        </div>

        <Button
          type="button"
          onClick={handleExport}
          disabled={exportDisabled}
          className="w-full sm:w-auto"
        >
          <Download />
          Export
        </Button>
      </div>

      {eventsError ? (
        <Card>
          <CardContent className="py-12 text-center text-destructive">
            {eventsError}
          </CardContent>
        </Card>
      ) : !selectedEventId ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Select an event to view the absence report.
          </CardContent>
        </Card>
      ) : reportQuery.isLoading ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Loading…
          </CardContent>
        </Card>
      ) : reportQuery.isError ? (
        <Card>
          <CardContent className="py-12 text-center text-destructive">
            {errorMessage(reportQuery.error, 'Unable to load the absence report.')}
          </CardContent>
        </Card>
      ) : !report || report.rows.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No students match the selected filters.
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          {groups.map((program) => (
            <section key={program.key} aria-label={program.programName}>
              <h3 className="border-b border-border bg-muted/50 px-4 py-3 text-sm font-semibold text-foreground">
                {program.programName}
              </h3>
              {program.yearLevels.map((yearGroup) => (
                <div key={yearGroup.key}>
                  <h4 className="px-4 pt-4 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {yearGroup.yearLevelName}
                  </h4>
                  <ResponsiveTable
                    framed={false}
                    ariaLabel={`${program.programName} — ${yearGroup.yearLevelName}`}
                    items={yearGroup.rows}
                    rowKey={(row) => row.schoolStudentId}
                    minWidth="520px"
                    columns={ROSTER_COLUMNS}
                  />
                </div>
              ))}
            </section>
          ))}
        </div>
      )}

      <AbsenceReportPreviewDialog
        snapshot={exportSnapshot}
        onClose={() => setExportSnapshot(null)}
      />
    </div>
  );
}
