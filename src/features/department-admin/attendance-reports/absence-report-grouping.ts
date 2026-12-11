import type { AbsenceReportRow } from './absence-report.types';

export interface AbsenceYearLevelGroup {
  /** Stable key: the Year Level id, or "none" for the No Year Level group. */
  key: string;
  yearLevelId: number | null;
  /** Display name; "No Year Level" when the student has none on record. */
  yearLevelName: string;
  yearLevelSortOrder: number | null;
  rows: AbsenceReportRow[];
}

export interface AbsenceProgramGroup {
  /** Stable key: the Program id, or "none" for the No Program group. */
  key: string;
  programId: number | null;
  /** Display name; "No Program" when the student has none on record. */
  programName: string;
  yearLevels: AbsenceYearLevelGroup[];
}

const compareStrings = (a: string, b: string): number =>
  a.localeCompare(b, undefined, { sensitivity: 'base' });

/** Within a Year Level group: Total Absences desc, then Full Name, then Student ID Number. */
const compareRows = (a: AbsenceReportRow, b: AbsenceReportRow): number =>
  b.totalAbsences - a.totalAbsences ||
  compareStrings(a.fullName, b.fullName) ||
  compareStrings(a.schoolStudentId, b.schoolStudentId);

/**
 * Groups report rows under Program headers (alphabetical, "No Program" last)
 * and Year Level subheaders (sort order, "No Year Level" last). Groups with
 * zero students never appear. Shared by the table (and, later, the export
 * preview/PDF) so every presentation derives the same ordering.
 */
export function groupAbsenceRows(
  rows: AbsenceReportRow[],
): AbsenceProgramGroup[] {
  const programs = new Map<string, AbsenceProgramGroup>();
  const yearLevelsByProgram = new Map<string, Map<string, AbsenceYearLevelGroup>>();

  for (const row of rows) {
    const programKey = row.programId == null ? 'none' : String(row.programId);
    let program = programs.get(programKey);
    if (!program) {
      program = {
        key: programKey,
        programId: row.programId,
        programName: row.programName ?? 'No Program',
        yearLevels: [],
      };
      programs.set(programKey, program);
      yearLevelsByProgram.set(programKey, new Map());
    }

    const yearLevels = yearLevelsByProgram.get(programKey)!;
    const yearKey = row.yearLevelId == null ? 'none' : String(row.yearLevelId);
    let yearGroup = yearLevels.get(yearKey);
    if (!yearGroup) {
      yearGroup = {
        key: yearKey,
        yearLevelId: row.yearLevelId,
        yearLevelName: row.yearLevelName ?? 'No Year Level',
        yearLevelSortOrder: row.yearLevelSortOrder,
        rows: [],
      };
      yearLevels.set(yearKey, yearGroup);
      program.yearLevels.push(yearGroup);
    }
    yearGroup.rows.push(row);
  }

  const orderedPrograms = [...programs.values()].sort((a, b) => {
    if (a.programId == null) return 1;
    if (b.programId == null) return -1;
    return (
      compareStrings(a.programName, b.programName) || a.programId - b.programId
    );
  });

  for (const program of orderedPrograms) {
    program.yearLevels.sort((a, b) => {
      if (a.yearLevelId == null) return 1;
      if (b.yearLevelId == null) return -1;
      return (
        (a.yearLevelSortOrder ?? Number.MAX_SAFE_INTEGER) -
          (b.yearLevelSortOrder ?? Number.MAX_SAFE_INTEGER) ||
        compareStrings(a.yearLevelName, b.yearLevelName) ||
        a.yearLevelId - b.yearLevelId
      );
    });
    for (const yearGroup of program.yearLevels) {
      yearGroup.rows.sort(compareRows);
    }
  }

  return orderedPrograms;
}
