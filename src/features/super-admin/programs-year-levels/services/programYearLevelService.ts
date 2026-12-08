import api from '@/service/api';
import type { AcademicProgram, YearLevel } from '../types';

export interface YearLevelPayload {
  name: string;
  sortOrder: number;
}

export const programYearLevelService = {
  /** `GET /api/program` — Super Admin only; includes deactivated programs. */
  async getPrograms(): Promise<AcademicProgram[]> {
    const { data } = await api.get<AcademicProgram[]>('/program');
    return Array.isArray(data) ? data : [];
  },

  /** `GET /api/program/active` — anonymous; active programs only, for pickers. */
  async getActivePrograms(): Promise<AcademicProgram[]> {
    const { data } = await api.get<AcademicProgram[]>('/program/active');
    return Array.isArray(data) ? data : [];
  },

  /** `POST /api/program` — name only. */
  async createProgram(name: string): Promise<AcademicProgram> {
    const { data } = await api.post<AcademicProgram>('/program', { name });
    return data;
  },

  /** `PUT /api/program/{id}` — name only. */
  async updateProgram(programId: number, name: string): Promise<AcademicProgram> {
    const { data } = await api.put<AcademicProgram>(`/program/${programId}`, { name });
    return data;
  },

  /** `PATCH /api/program/{id}/status` — activate or deactivate. */
  async setProgramStatus(programId: number, isActive: boolean): Promise<AcademicProgram> {
    const { data } = await api.patch<AcademicProgram>(`/program/${programId}/status`, {
      isActive,
    });
    return data;
  },

  /** `GET /api/year-level` — Super Admin only; includes deactivated year levels. */
  async getYearLevels(): Promise<YearLevel[]> {
    const { data } = await api.get<YearLevel[]>('/year-level');
    return Array.isArray(data) ? data : [];
  },

  /** `GET /api/year-level/active` — anonymous; ordered by sort order, active only, for pickers. */
  async getActiveYearLevels(): Promise<YearLevel[]> {
    const { data } = await api.get<YearLevel[]>('/year-level/active');
    return Array.isArray(data) ? data : [];
  },

  /** `POST /api/year-level` — name and sort order. */
  async createYearLevel(payload: YearLevelPayload): Promise<YearLevel> {
    const { data } = await api.post<YearLevel>('/year-level', payload);
    return data;
  },

  /** `PUT /api/year-level/{id}` — name and sort order. */
  async updateYearLevel(yearLevelId: number, payload: YearLevelPayload): Promise<YearLevel> {
    const { data } = await api.put<YearLevel>(`/year-level/${yearLevelId}`, payload);
    return data;
  },

  /** `PATCH /api/year-level/{id}/status` — activate or deactivate. */
  async setYearLevelStatus(yearLevelId: number, isActive: boolean): Promise<YearLevel> {
    const { data } = await api.patch<YearLevel>(`/year-level/${yearLevelId}/status`, {
      isActive,
    });
    return data;
  },
};

export default programYearLevelService;
