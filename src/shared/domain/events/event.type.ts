export interface Event {
  eventId: number;
  title: string;
  /** Year-level ids; empty means visible to all students. */
  targetYearLevels: number[];
  /** Index-aligned with `targetYearLevels`; keeps deactivated targets readable. */
  targetYearLevelNames: string[];
}

export interface EventFormData {
  title: string;
  targetYearLevels: number[];
}
