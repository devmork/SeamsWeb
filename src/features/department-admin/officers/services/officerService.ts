import api from '@/service/api';
import type { ManagedOfficer } from '../types';

export const officerService = {
  /** `GET /api/officer` — department_admin only. */
  async getOfficers(): Promise<ManagedOfficer[]> {
    const { data } = await api.get<ManagedOfficer[]>('/officer');
    return Array.isArray(data) ? data : [];
  },

  /**
   * `POST /api/officer/accounts` — invites a brand-new officer account into
   * the caller's department. The temporary password is emailed to the
   * officer. An email that already belongs to an account is refused (409),
   * never converted.
   */
  async inviteOfficer(email: string): Promise<number> {
    const { data } = await api.post<number>('/officer/accounts', { email });
    return data;
  },

  /**
   * `DELETE /api/officer/{userId}` — hard-deletes the officer account
   * (irreversible; the email becomes reusable). Own department admin or
   * Super Admin only; cross-department targets are refused (409).
   */
  async removeOfficer(userId: number): Promise<number> {
    const { data } = await api.delete<number>(`/officer/${userId}`);
    return data;
  },
};

export default officerService;
