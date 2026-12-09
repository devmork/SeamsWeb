import api from '@/service/api';
import type {
  Attendance,
  AttendanceFormData,
  AttendanceQrResponse,
} from '@/shared/domain/attendances';

function toRequestPayload(data: AttendanceFormData) {
  // Date and times-of-day travel as Philippine Time calendar values
  // ("yyyy-MM-dd" + "HH:mm"); the API derives UTC instants from them.
  return {
    title: data.title,
    date: data.date,
    session: data.session,
    logType: data.logType,
    startTime: data.startTime,
    endTime: data.endTime,
  };
}

export const attendanceService = {
  getAllAttendance: async (eventId?: number): Promise<Attendance[]> => {
    const response = await api.get<Attendance[]>('/attendance', {
      params: eventId ? { eventId } : {},
    });
    return response.data;
  },

  getAttendanceByEventId: async (eventId: number): Promise<Attendance[]> => {
    if (!eventId || eventId <= 0) {
      throw new Error('Invalid event ID');
    }
    const response = await api.get<Attendance[]>(
      `/attendance/event/${eventId}`,
    );
    return response.data;
  },

  getAttendanceQr: async (
    attendanceId: number,
  ): Promise<AttendanceQrResponse> => {
    const response = await api.get<AttendanceQrResponse>(
      `/attendance/${attendanceId}/qr`,
    );
    return response.data;
  },

  createAttendance: async (
    eventId: number,
    data: AttendanceFormData,
  ): Promise<Attendance> => {
    const response = await api.post<Attendance>(
      `/attendance/${eventId}`,
      toRequestPayload(data),
    );
    return response.data;
  },

  updateAttendance: async (
    attendanceId: number,
    data: AttendanceFormData,
  ): Promise<void> => {
    await api.put(`/attendance/${attendanceId}`, toRequestPayload(data));
  },

  deleteAttendance: async (attendanceId: number): Promise<void> => {
    await api.delete(`/attendance/${attendanceId}`);
  },
};

export default attendanceService;
