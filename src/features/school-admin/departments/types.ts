/** Mirrors `SeamsApp.DTOs.Department.DepartmentResponse`. */
export interface ManagedDepartment {
  departmentId: number;
  schoolId: number;
  name: string;
  description: string | null;
  /** 1 active, 0 inactive. */
  status: number;
  adminEmail: string | null;
  officerCount: number;
  eventCount: number;
}
