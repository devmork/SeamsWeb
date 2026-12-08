import { AppSidebar } from '../components/AppSidebar';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { navigationData } from '@/config/navigation';
import { Toaster } from '@/components/ui/sonner';
import { useAuthStore } from '@/features/auth/Stores/AuthStore';
import type { UserRole } from '@/features/auth/types';
import { ACCESS_TOKEN_REFRESH_LEEWAY_MS, getTokenExpiry } from '@/features/auth/authToken';
import { refreshSession } from '@/service/api';

export default function AuthenticatedLayout() {
  const location = useLocation();
  // Subscribe rather than reading `getState()` once: the layout has to react
  // when the user logs out.
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const expiresAt = useAuthStore((state) => state.expiresAt);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const navigate = useNavigate();

  // Renew the session shortly before the access token expires, while the user
  // remains on an authenticated page. A failed renewal clears auth and goes to
  // sign-in. The API interceptor remains the fallback for mid-request expiry.
  useEffect(() => {
    const expiry = getTokenExpiry(expiresAt);
    if (!user || !accessToken || expiry === null) return;

    const renew = () => {
      void refreshSession().then((renewed) => {
        if (!renewed) void navigate({ to: '/login' });
      });
    };
    const renewAt = refreshToken
      ? expiry - ACCESS_TOKEN_REFRESH_LEEWAY_MS
      : expiry;
    const delay = renewAt - Date.now();

    if (!Number.isFinite(delay) || delay <= 0) {
      renew();
      return;
    }

    const timer = window.setTimeout(() => {
      if (useAuthStore.getState().accessToken === accessToken) renew();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [accessToken, expiresAt, navigate, refreshToken, user]);

  // `_authenticated/route.tsx` already guards entry, and the logout action
  // navigates to /login itself. Rendering nothing here (instead of a
  // `<Navigate>`) avoids re-throwing a redirect on every render while that
  // navigation lands, which used to peg the renderer.
  if (!user) return null;

  const role = user.role.toLowerCase() as UserRole;
  const navItems = navigationData.navByRole[role] || [];

  let currentTitle = 'Dashboard';
  for (const item of navItems) {
    if (item.url === location.pathname) {
      currentTitle = item.name;
      break;
    }
    if ('items' in item && Array.isArray(item.items)) {
      const subItem = item.items.find(
        (sub: { name: string; url: string }) => sub.url === location.pathname,
      );
      if (subItem) {
        currentTitle = subItem.name;
        break;
      }
    }
  }

  return (
    <SidebarProvider>
      <AppSidebar role={role} />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border bg-background px-4">
          <SidebarTrigger className="-ml-1" />
          <div className="h-4 w-px bg-border mx-2" />
          <span className="text-lg font-semibold leading-[1.4] text-foreground">{currentTitle}</span>
        </header>
        <main className="p-4 md:p-6">
          <Outlet />
          <Toaster />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
