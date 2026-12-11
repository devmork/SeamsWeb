import { queryOptions } from '@tanstack/react-query';
import { programYearLevelKeys } from './queryKeys';
import { programYearLevelService } from './services/programYearLevelService';
import type { AcademicProgram, YearLevel } from './types';

export const activeProgramsQuery = queryOptions({
  queryKey: programYearLevelKeys.activePrograms,
  queryFn: () => programYearLevelService.getActivePrograms(),
});

export const activeYearLevelsQuery = queryOptions({
  queryKey: programYearLevelKeys.activeYearLevels,
  queryFn: () => programYearLevelService.getActiveYearLevels(),
});

export interface PickerOption {
  id: number;
  name: string;
  /** Present on report facets/pickers where deactivation state is known. */
  isDeactivated?: boolean;
  /** Year Level sort order, when known. */
  sortOrder?: number;
}

export const toProgramOption = (program: AcademicProgram): PickerOption => ({
  id: program.programId,
  name: program.name,
  isDeactivated: program.isDeactivated,
});

export const toYearLevelOption = (yearLevel: YearLevel): PickerOption => ({
  id: yearLevel.yearLevelId,
  name: yearLevel.name,
  isDeactivated: yearLevel.isDeactivated,
  sortOrder: yearLevel.sortOrder,
});

/**
 * Active options plus any saved value that has since been deactivated, so an
 * existing record keeps its current selection on edit. Ids are unique.
 */
export function withSavedOptions(
  active: PickerOption[],
  saved: PickerOption[],
): PickerOption[] {
  const known = new Set(active.map((option) => option.id));
  const missing = saved.filter((option, index) => {
    if (known.has(option.id)) return false;
    known.add(option.id);
    return saved.findIndex((other) => other.id === option.id) === index;
  });
  return [...active, ...missing];
}
