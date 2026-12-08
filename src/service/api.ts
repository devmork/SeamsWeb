import axios from 'axios';
import { useAuthStore } from '@/features/auth/Stores/AuthStore';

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
    /** Skip the 401 → clear-credentials/sign-in handling (login, logout calls). */
    skipAuthRedirect?: boolean;
    /** Do not attach the stored bearer token to this call. */
    skipBearer?: boolean;
  }
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — attaches the bearer token (when one is stored) and
// leaves multipart uploads to set their own Content-Type.
api.interceptors.request.use((config) => {
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  if (!config.skipBearer) {
    const accessToken = useAuthStore.getState().accessToken;
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
  }

  return config;
});

// Response interceptor — a 401 on an authenticated call means the access
// token is expired or invalid: clear the stored credentials so the route
// guards bounce to sign-in, and go there directly. Calls that opted out
// (the login call itself, whose bad-password 401 belongs to the form, and
// logout, which clears locally anyway) are untouched, as are anonymous
// calls when no credentials were ever stored.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const config = error.config;

    if (status === 401 && config && !config.skipAuthRedirect) {
      const { accessToken, user } = useAuthStore.getState();
      if (accessToken || user) {
        useAuthStore.getState().clearAuth();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;
