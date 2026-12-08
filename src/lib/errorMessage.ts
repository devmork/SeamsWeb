/**
 * Extracts a human-readable message from an API failure: the backend's
 * `{ error }` refusal string when present, otherwise the first message of
 * an ASP.NET validation-problem `{ errors: { field: [msg] } }` map,
 * otherwise the caller's fallback.
 */
export function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const data = (error as { response?: { data?: unknown } }).response?.data;
    if (data && typeof data === 'object') {
      const message = (
        data as Record<string, unknown>
      ).error ?? (data as Record<string, unknown>).Error;
      if (typeof message === 'string' && message) return message;
      // ASP.NET validation problems return a { errors: { field: [msg] } } map.
      if ('errors' in data && data.errors && typeof data.errors === 'object') {
        const first = Object.values(
          data.errors as Record<string, unknown>,
        ).flat()[0];
        if (typeof first === 'string' && first) return first;
      }
    }
  }
  return fallback;
}
