import api from '@/service/api';
import type { ScanResult } from '../scan.type';

export const scanService = {
  /**
   * Submit one scanned Session QR token. The API validates the signature,
   * rotation, session window and duplicates, and answers 409 with a
   * user-facing `error` message on refusal.
   */
  submitToken: async (token: string): Promise<ScanResult> => {
    const response = await api.post<ScanResult>('/attendance-record/scan', {
      token,
    });
    return response.data;
  },
};

export default scanService;
