import api from '@/service/api';
import type { AbsenceReport } from '../absence-report.types';

export const absenceReportService = {
  /**
   * `GET /api/attendance-record/absence-report?eventId={id}&programIds={n}&yearLevelIds={n}`
   * The list filters travel as repeated query keys, built explicitly so the
   * serialization does not depend on axios array-param defaults. Blank lists
   * are unrestricted.
   */
  getAbsenceReport: async (
    eventId: number,
    programIds: number[],
    yearLevelIds: number[],
  ): Promise<AbsenceReport> => {
    const params = new URLSearchParams();
    params.append('eventId', String(eventId));
    for (const programId of programIds) {
      params.append('programIds', String(programId));
    }
    for (const yearLevelId of yearLevelIds) {
      params.append('yearLevelIds', String(yearLevelId));
    }
    const response = await api.get<AbsenceReport>(
      `/attendance-record/absence-report?${params.toString()}`,
    );
    return response.data;
  },
};

export default absenceReportService;
