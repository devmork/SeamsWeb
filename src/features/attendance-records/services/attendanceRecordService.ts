import api from '@/service/api';
import type {
  AttendanceRecordRequest,
  AttendanceRecordResponse,
} from '../types';

export const attendanceRecordService = {
  /** `GET /api/attendance-record` — superadmin, admin, officer. */
  getAll: async (): Promise<AttendanceRecordResponse[]> => {
    const { data } = await api.get<AttendanceRecordResponse[]>(
      '/attendance-record',
    );
    return data;
  },

  /** `GET /api/attendance-record/attendance/{id}` — superadmin, admin, officer. */
  getByAttendanceId: async (
    attendanceId: number,
  ): Promise<AttendanceRecordResponse[]> => {
    const { data } = await api.get<AttendanceRecordResponse[]>(
      `/attendance-record/attendance/${attendanceId}`,
    );
    return data;
  },

  /** `POST /api/attendance-record` — superadmin, admin, officer. */
  create: async (
    payload: AttendanceRecordRequest,
  ): Promise<AttendanceRecordResponse> => {
    const { data } = await api.post<AttendanceRecordResponse>(
      '/attendance-record',
      payload,
    );
    return data;
  },

  /**
   * `POST /api/attendance-record/scan` — student only. Submits the token read
   * from the officer's rotating session QR.
   */
  scan: async (token: string): Promise<AttendanceRecordResponse> => {
    const { data } = await api.post<AttendanceRecordResponse>(
      '/attendance-record/scan',
      { token },
    );
    return data;
  },
};

export default attendanceRecordService;
