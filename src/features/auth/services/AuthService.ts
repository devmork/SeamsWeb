import api from '@/service/api';
import type {
  LoginData,
  SignupData,
  SignupResponse,
  AuthResponse,
} from '../types';
import { useAuthStore } from '../Stores/AuthStore';

export const signUp = async (data: SignupData): Promise<SignupResponse> => {
  const response = await api.post<SignupResponse>(
    '/student-application/signup',
    data,
  );
  return response.data;
};

export const verifyEmail = async (
  email: string,
  code: string,
): Promise<void> => {
  await api.post('/auth/verify-email', { email, code });
};

export const resendVerification = async (email: string): Promise<void> => {
  await api.post('/auth/resend-verification', { email });
};

export const logIn = async (data: LoginData): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/auth/login', data, {
    // Bad credentials return 401 — that must pass through to the login
    // form's error, not clear credentials or bounce.
    skipAuthRedirect: true,
    skipBearer: true,
  });
  const { accessToken, expiresAt } = response.data;
  useAuthStore.getState().setTokens({
    accessToken: accessToken ?? null,
    expiresAt: expiresAt ?? null,
  });
  return response.data;
};

/** Read the current user from the Zustand store (works outside React). */
export const getCurrentUser = () => useAuthStore.getState().user;

/**
 * Access-token logout (bearer-authenticated, no body; the server is
 * stateless), then clears the local store. The local clear happens even if
 * the call fails (the token may already be expired).
 */
export const logOut = async (): Promise<void> => {
  try {
    await api.post('/auth/logout', undefined, {
      skipAuthRedirect: true,
    });
  } catch {
    // ignore — clear locally regardless
  } finally {
    useAuthStore.getState().clearAuth();
  }
};

export const authService = {
  signUp,
  logIn,
  logOut,
  getCurrentUser,
};

export default authService;
