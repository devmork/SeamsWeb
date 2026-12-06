import api from '@/service/api';
import type { ManagedSchool, SubscriptionStatus } from '../types';

/** Mirrors `SeamsApp.DTOs.School.RegisterSchoolRequest`. */
export interface RegisterSchoolData {
  name: string;
  emailDomains: string[];
  /** The invited school admin; the account is created when they accept. */
  adminEmail: string;
}

export const schoolService = {
  /** `GET /api/school` — ceo only. */
  async getSchools(): Promise<ManagedSchool[]> {
    const { data } = await api.get<ManagedSchool[]>('/school');
    return Array.isArray(data) ? data : [];
  },

  /** `POST /api/school` — ceo only. Creates the school and its active subscription. */
  async registerSchool(payload: RegisterSchoolData): Promise<ManagedSchool> {
    const { data } = await api.post<ManagedSchool>('/school', payload);
    return data;
  },

  /** `PATCH /api/school/{id}/subscription` — ceo only. */
  async updateSubscription(
    schoolId: number,
    status: SubscriptionStatus,
  ): Promise<ManagedSchool> {
    const { data } = await api.patch<ManagedSchool>(
      `/school/${schoolId}/subscription`,
      { status },
    );
    return data;
  },

  /** `PATCH /api/school/{id}` — ceo only. 1 = operating, 0 = closed. */
  async setActive(schoolId: number, active: number): Promise<ManagedSchool> {
    const { data } = await api.patch<ManagedSchool>(`/school/${schoolId}`, {
      active,
    });
    return data;
  },

  /** `POST /api/school/{id}/invitation` — ceo only. Replaces the outstanding invite. */
  async reissueInvitation(schoolId: number, email: string): Promise<void> {
    await api.post(`/school/${schoolId}/invitation`, { email });
  },
};

export default schoolService;
