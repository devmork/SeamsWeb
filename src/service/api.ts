import axios from 'axios';
import { readPersistedAuthState, useAuthStore } from '@/features/auth/Stores/AuthStore';
import { isAccessTokenDueForRefresh, isActiveAccessToken } from '@/features/auth/authToken';
import { authResponseToUser, type AuthResponse } from '@/features/auth/types';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://localhost:7122/api';

// Bearer-token auth: the short-lived access token issued at sign-in is sent
// as an Authorization header on every call. There are no cookies, no
// credentials mode, and no CSRF tokens. The refresh token travels in the JSON
// body of POST /auth/refresh and is rotated on every use. When the access token
// expires, the client renews it with the refresh token; if that fails, the
// stored credentials are cleared and the user signs in again.
declare module 'axios' {
  export interface AxiosRequestConfig {
    /** Skip the 401 handling (login, logout calls). */
    skipAuthRedirect?: boolean;
    /** Do not attach the stored bearer token to this call. */
    skipBearer?: boolean;
    /** Do not renew the session before or after this call (logout). */
    skipRefresh?: boolean;
    /** Set once this call has been retried after a refresh. */
    authRetried?: boolean;
  }
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let inFlightRefresh: Promise<boolean> | null = null;

/**
 * Renews the access token with the stored refresh token. Concurrent callers
 * share one request. Resolves false when the session could not be renewed,
 * with local auth cleared.
 */
export function refreshSession(): Promise<boolean> {
  if (!inFlightRefresh) {
    inFlightRefresh = performRefresh().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

/** Resolves once any in-flight refresh has settled. Never rejects. */
export async function waitForRefresh(): Promise<void> {
  await inFlightRefresh;
}

async function performRefresh(): Promise<boolean> {
  const { refreshToken } = useAuthStore.getState();
  if (!refreshToken) {
    useAuthStore.getState().clearAuth();
    return false;
  }

  try {
    // Plain axios: no bearer header and no interceptors, so the refresh call
    // cannot recurse into itself.
    const { data } = await axios.post<AuthResponse>(
      `${API_BASE_URL}/auth/refresh`,
      { refreshToken },
    );
    const user = authResponseToUser(data);
    if (!user || !isActiveAccessToken(data.accessToken, data.expiresAt) || !data.refreshToken) {
      throw new Error('Invalid refresh response');
    }

    // The refreshed token carries the current role, so adopt the profile now.
    useAuthStore.getState().setUser(user);
    useAuthStore.getState().setTokens({
      accessToken: data.accessToken,
      expiresAt: data.expiresAt,
      refreshToken: data.refreshToken,
      refreshTokenExpiresAt: data.refreshTokenExpiresAt,
    });
    return true;
  } catch {
    return adoptNewerStoredSession(refreshToken);
  }
}

/**
 * A failed refresh may only mean another tab rotated the token first. If the
 * persisted store holds a different, live refresh token, adopt it instead of
 * signing out.
 */
function adoptNewerStoredSession(failedRefreshToken: string): boolean {
  const stored = readPersistedAuthState();
  if (
    stored?.refreshToken &&
    stored.refreshToken !== failedRefreshToken &&
    isActiveAccessToken(stored.accessToken, stored.expiresAt)
  ) {
    useAuthStore.getState().setTokens({
      accessToken: stored.accessToken,
      expiresAt: stored.expiresAt,
      refreshToken: stored.refreshToken,
      refreshTokenExpiresAt: stored.refreshTokenExpiresAt,
    });
    return true;
  }

  useAuthStore.getState().clearAuth();
  return false;
}

function redirectToLogin() {
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

// Request interceptor: renews the access token shortly before it expires,
// then attaches the bearer token (when one is stored). Multipart uploads set
// their own Content-Type.
api.interceptors.request.use(async (config) => {
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  if (!config.skipBearer && !config.skipRefresh) {
    const { refreshToken, expiresAt } = useAuthStore.getState();
    if (refreshToken && isAccessTokenDueForRefresh(expiresAt)) {
      if (!(await refreshSession())) redirectToLogin();
    }
  }

  if (!config.skipBearer) {
    const accessToken = useAuthStore.getState().accessToken;
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
  }

  return config;
});

// Response interceptor: a 401 on an authenticated call first tries one
// refresh and one retry of the original call. If that fails, clear the stored
// credentials so the route guards bounce to sign-in, and go there directly.
// Calls that opted out (login, whose bad-password 401 belongs to the form, and
// logout, which clears locally anyway) are untouched, as are anonymous calls
// when no credentials were ever stored.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const config = error.config;

    if (status !== 401 || !config || config.skipAuthRedirect) {
      return Promise.reject(error);
    }

    const { accessToken, user } = useAuthStore.getState();
    if (!accessToken && !user) {
      return Promise.reject(error);
    }

    if (!config.skipRefresh && !config.authRetried) {
      config.authRetried = true;
      if (await refreshSession()) {
        return api.request(config);
      }
    } else {
      useAuthStore.getState().clearAuth();
    }

    redirectToLogin();
    return Promise.reject(error);
  },
);

export default api;
