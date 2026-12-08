export function getTokenExpiry(expiresAt: string | null | undefined): number | null {
  if (typeof expiresAt !== 'string' || expiresAt.trim().length === 0) return null;

  const expiry = Date.parse(expiresAt);
  return Number.isFinite(expiry) ? expiry : null;
}

export const ACCESS_TOKEN_REFRESH_LEEWAY_MS = 60_000;

/** True when the access token is expired or within the refresh leeway. */
export function isAccessTokenDueForRefresh(
  expiresAt: string | null | undefined,
  now = Date.now(),
): boolean {
  const expiry = getTokenExpiry(expiresAt);
  return expiry === null || expiry - ACCESS_TOKEN_REFRESH_LEEWAY_MS <= now;
}

export function isActiveAccessToken(
  accessToken: string | null | undefined,
  expiresAt: string | null | undefined,
  now = Date.now(),
): boolean {
  const expiry = getTokenExpiry(expiresAt);
  return (
    typeof accessToken === 'string' &&
    accessToken.trim().length > 0 &&
    expiry !== null &&
    expiry > now
  );
}
