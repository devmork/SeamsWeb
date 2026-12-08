import api, { refreshSession } from '@/service/api';
import type {
  LoginData,
  SignupData,
  SignupResponse,
  AuthResponse,
  User,
} from '../types';
import { useAuthStore } from '../Stores/AuthStore';
import { normalizeRole } from '../types';
import { isAccessTokenDueForRefresh, isActiveAccessToken } from '../authToken';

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
  const { accessToken, expiresAt, refreshToken, refreshTokenExpiresAt } =
    response.data;
  if (!isActiveAccessToken(accessToken, expiresAt)) {
    useAuthStore.getState().clearAuth();
    throw new Error('Invalid authentication response');
  }

  useAuthStore.getState().setTokens({
    accessToken,
    expiresAt,
    refreshToken,
    refreshTokenExpiresAt,
  });
  return response.data;
};

export function authResponseToUser(response: AuthResponse): User | null {
  const role = normalizeRole(response.role);
  if (!role) return null;

  return {
    id: response.userId,
    name: response.email.split('@')[0],
    email: response.email,
    role,
    avatar: null,
  };
}

let authValidationPromise: Promise<boolean> | null = null;
let validatedAccessToken: string | null = null;

const validateCurrentUser = async (): Promise<boolean> => {
  const { accessToken } = useAuthStore.getState();
  if (validatedAccessToken === accessToken) return true;

  try {
    const { data } = await api.get<AuthResponse>('/auth/me');
    const user = authResponseToUser(data);
    if (!user) {
      useAuthStore.getState().clearAuth();
      return false;
    }

    useAuthStore.getState().setUser(user);
    validatedAccessToken = useAuthStore.getState().accessToken;
    return true;
  } catch {
    useAuthStore.getState().clearAuth();
    validatedAccessToken = null;
    return false;
  }
};

/**
 * Validate persisted credentials once before an authenticated route loads.
 * An expired or near-expiry access token is renewed with the refresh token
 * first. The promise is shared so nested route `beforeLoad` calls cannot
 * duplicate the current-user request during one navigation.
 */
export const validatePersistedAuth = (): Promise<boolean> => {
  if (authValidationPromise) return authValidationPromise;

  const state = useAuthStore.getState();
  if (!state.user) {
    state.clearAuth();
    validatedAccessToken = null;
    return Promise.resolve(false);
  }

  const needsRenewal = state.refreshToken
    ? isAccessTokenDueForRefresh(state.expiresAt)
    : !isActiveAccessToken(state.accessToken, state.expiresAt);

  authValidationPromise = (async () => {
    if (needsRenewal && !(await refreshSession())) return false;
    return validateCurrentUser();
  })().finally(() => {
    authValidationPromise = null;
  });

  return authValidationPromise;
};

/** Read the current user from the Zustand store (works outside React). */
export const getCurrentUser = () => useAuthStore.getState().user;

/**
 * Logout posts the stored refresh token so the server revokes this device's
 * session, then clears the local store. The local clear happens even if the
 * call fails. The call skips renewal: a renewed token would make the posted
 * one stale.
 */
export const logOut = async (): Promise<void> => {
  const { refreshToken } = useAuthStore.getState();
  try {
    await api.post(
      '/auth/logout',
      { refreshToken },
      { skipAuthRedirect: true, skipRefresh: true },
    );
  } catch {
    // ignore: clear locally regardless
  } finally {
    useAuthStore.getState().clearAuth();
  }
};

export const authService = {
  signUp,
  logIn,
  logOut,
  getCurrentUser,
  validatePersistedAuth,
};

export default authService;
