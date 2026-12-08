import api from '@/service/api';
import type {
  LoginData,
  SignupData,
  SignupResponse,
  AuthResponse,
  User,
} from '../types';
import { useAuthStore } from '../Stores/AuthStore';
import { normalizeRole } from '../types';
import { isActiveAccessToken } from '../authToken';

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
  if (!isActiveAccessToken(accessToken, expiresAt)) {
    useAuthStore.getState().clearAuth();
    throw new Error('Invalid authentication response');
  }

  useAuthStore.getState().setTokens({
    accessToken,
    expiresAt,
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

/**
 * Validate persisted credentials once before an authenticated route loads.
 * The promise is shared so nested route `beforeLoad` calls cannot duplicate
 * the current-user request during one navigation.
 */
export const validatePersistedAuth = (): Promise<boolean> => {
  if (authValidationPromise) return authValidationPromise;

  const state = useAuthStore.getState();
  if (!state.user || !isActiveAccessToken(state.accessToken, state.expiresAt)) {
    state.clearAuth();
    validatedAccessToken = null;
    return Promise.resolve(false);
  }
  if (validatedAccessToken === state.accessToken) return Promise.resolve(true);

  authValidationPromise = api
    .get<AuthResponse>('/auth/me')
    .then(({ data }) => {
      const user = authResponseToUser(data);
      if (!user) {
        useAuthStore.getState().clearAuth();
        return false;
      }

      useAuthStore.getState().setUser(user);
      validatedAccessToken = useAuthStore.getState().accessToken;
      return true;
    })
    .catch(() => {
      useAuthStore.getState().clearAuth();
      validatedAccessToken = null;
      return false;
    })
    .finally(() => {
      authValidationPromise = null;
    });

  return authValidationPromise;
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
  validatePersistedAuth,
};

export default authService;
