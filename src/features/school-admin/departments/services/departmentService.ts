import api from '@/service/api';
import type { ManagedDepartment } from '../types';

export interface CreateDepartmentData {
  name: string;
  description?: string;
  adminEmail: string;
}

export const departmentService = {
  /** `GET /api/department` — school_admin only, scoped to their school. */
  async getDepartments(): Promise<ManagedDepartment[]> {
    const { data } = await api.get<ManagedDepartment[]>('/department');
    return Array.isArray(data) ? data : [];
  },

  /** `POST /api/department` — creates the department and its admin. */
  async createDepartment(payload: CreateDepartmentData): Promise<ManagedDepartment> {
    const { data } = await api.post<ManagedDepartment>('/department', payload);
    return data;
  },

  /** `PATCH /api/department/{id}` — rename, re-describe, or activate/deactivate. */
  async updateDepartment(
    departmentId: number,
    payload: { name?: string; description?: string; status?: number },
  ): Promise<ManagedDepartment> {
    const { data } = await api.patch<ManagedDepartment>(
      `/department/${departmentId}`,
      payload,
    );
    return data;
  },
};

export default departmentService;
