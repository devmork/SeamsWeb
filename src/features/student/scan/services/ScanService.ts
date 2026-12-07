import { isAxiosError } from 'axios';
import api from '@/service/api';
import type { ScanResult } from '../scan.type';

/**
 * The API's user-facing refusal copy from a `409` (`{ error: string }`).
 * Returns `null` for any other failure or an empty/missing message so the
 * caller can fall back to a generic retry message.
 */
export function getScanRefusalMessage(error: unknown): string | null {
  if (!isAxiosError(error) || error.response?.status !== 409) return null;

  const data: unknown = error.response.data;
  if (!data || typeof data !== 'object') return null;

  const message = (data as { error?: unknown }).error;
  if (typeof message !== 'string' || message.trim() === '') return null;
  return message;
}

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
