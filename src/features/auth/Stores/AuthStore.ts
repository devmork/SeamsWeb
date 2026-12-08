import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '../types';
import { isActiveAccessToken } from '../authToken';

export const AUTH_STORAGE_KEY = 'auth-storage';

export interface AuthTokens {
    /** A newly issued access token. Null/undefined means "none issued" (see setTokens). */
    accessToken?: string | null;
    expiresAt?: string | null;
    refreshToken?: string | null;
    refreshTokenExpiresAt?: string | null;
}

interface AuthState {
    user: User | null;
    accessToken: string | null;
    expiresAt: string | null;
    refreshToken: string | null;
    refreshTokenExpiresAt: string | null;
    setUser: (user: User) => void;
    setTokens: (tokens: AuthTokens) => void;
    clearAuth: () => void;
    isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            user: null,
            accessToken: null,
            expiresAt: null,
            refreshToken: null,
            refreshTokenExpiresAt: null,
            setUser: (user) => set({ user }),
            // Only a sign-in or refresh issues tokens. Responses like /api/auth/me carry
            // `accessToken: null`, which must never clobber the stored tokens.
            setTokens: (tokens) => {
                if (!tokens.accessToken) return;
                set({
                    accessToken: tokens.accessToken,
                    expiresAt: tokens.expiresAt ?? null,
                    refreshToken: tokens.refreshToken ?? null,
                    refreshTokenExpiresAt: tokens.refreshTokenExpiresAt ?? null,
                });
            },
            clearAuth: () =>
                set({
                    user: null,
                    accessToken: null,
                    expiresAt: null,
                    refreshToken: null,
                    refreshTokenExpiresAt: null,
                }),
            isAuthenticated: () => {
                const { user, accessToken, expiresAt } = get();
                return !!user && isActiveAccessToken(accessToken, expiresAt);
            },
        }),
        {
            name: AUTH_STORAGE_KEY,
            partialize: (state) => ({
                user: state.user,
                accessToken: state.accessToken,
                expiresAt: state.expiresAt,
                refreshToken: state.refreshToken,
                refreshTokenExpiresAt: state.refreshTokenExpiresAt,
            }),
        }
    )
);

/**
 * Reads the credentials another tab last persisted. Zustand writes
 * synchronously on every set, so this reflects rotations made elsewhere.
 */
export function readPersistedAuthState(): Partial<AuthState> | null {
    try {
        const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
        if (!raw) return null;
        return (JSON.parse(raw) as { state?: Partial<AuthState> }).state ?? null;
    } catch {
        return null;
    }
}
