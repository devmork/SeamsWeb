/** Mirrors `SeamsApp.DTOs.AcademicProgram.AcademicProgramResponse`. */
export interface AcademicProgram {
  programId: number;
  name: string;
  isDeactivated: boolean;
}

/** Mirrors `SeamsApp.DTOs.YearLevel.YearLevelResponse`. */
export interface YearLevel {
  yearLevelId: number;
  name: string;
  sortOrder: number;
  isDeactivated: boolean;
}
