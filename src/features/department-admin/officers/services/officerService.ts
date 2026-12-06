import api from '@/service/api';
import type { ManagedOfficer } from '../types';

export const officerService = {
  /** `GET /api/officer` — department_admin only. */
  async getOfficers(): Promise<ManagedOfficer[]> {
    const { data } = await api.get<ManagedOfficer[]>('/officer');
    return Array.isArray(data) ? data : [];
  },

  /**
   * `POST /api/officer/accounts` — registers a brand-new officer account in the
   * caller's department. The temporary password is emailed to the officer.
   */
  async createOfficerAccount(email: string): Promise<number> {
    const { data } = await api.post<number>('/officer/accounts', { email });
    return data;
  },

  /** `PATCH /api/officer/{userId}` — demotes the officer back to student. */
  async removeOfficer(userId: number): Promise<number> {
    const { data } = await api.patch<number>(`/officer/${userId}`);
    return data;
  },
};

export default officerService;
