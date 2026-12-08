import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '../types';
import { isActiveAccessToken } from '../authToken';

export interface AuthTokens {
    /** A newly issued access token. Null/undefined means "none issued" (see setTokens). */
    accessToken?: string | null;
    expiresAt?: string | null;
}

interface AuthState {
    user: User | null;
    accessToken: string | null;
    expiresAt: string | null;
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
            setUser: (user) => set({ user }),
            // Only a sign-in issues a token. Responses like /api/auth/me carry
            // `accessToken: null` — that must never clobber the stored token.
            setTokens: (tokens) => {
                if (!tokens.accessToken) return;
                set({
                    accessToken: tokens.accessToken,
                    expiresAt: tokens.expiresAt ?? null,
                });
            },
            clearAuth: () =>
                set({
                    user: null,
                    accessToken: null,
                    expiresAt: null,
                }),
            isAuthenticated: () => {
                const { user, accessToken, expiresAt } = get();
                return !!user && isActiveAccessToken(accessToken, expiresAt);
            },
        }),
        {
            name: 'auth-storage',
            partialize: (state) => ({
                user: state.user,
                accessToken: state.accessToken,
                expiresAt: state.expiresAt,
            }),
        }
    )
);
