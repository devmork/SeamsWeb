export interface Event {
  eventId: number;
  title: string;
  /** Program ids; empty means visible to all students. */
  targetPrograms: number[];
  /** Year-level ids; empty means visible to all students. */
  targetYearLevels: number[];
  /** Index-aligned with `targetYearLevels`; keeps deactivated targets readable. */
  targetYearLevelNames: string[];
  /** Active sessions on the event; shown in the card header before expanding. */
  sessionCount?: number;
}

export interface EventFormData {
  title: string;
  targetPrograms: number[];
  targetYearLevels: number[];
}
