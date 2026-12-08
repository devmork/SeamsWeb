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
import { getTokenExpiry } from '@/features/auth/authToken';

export default function AuthenticatedLayout() {
  const location = useLocation();
  // Subscribe rather than reading `getState()` once: the layout has to react
  // when the user logs out.
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const expiresAt = useAuthStore((state) => state.expiresAt);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const navigate = useNavigate();

  // Sign out proactively while the user remains on an authenticated page.
  // The API interceptor remains the fallback for server-side expiry/revocation.
  useEffect(() => {
    const expiry = getTokenExpiry(expiresAt);
    if (!user || !accessToken || expiry === null) return;

    const delay = expiry - Date.now();
    const expire = () => {
      if (useAuthStore.getState().accessToken !== accessToken) return;
      clearAuth();
      void navigate({ to: '/login' });
    };

    if (!Number.isFinite(delay) || delay <= 0) {
      expire();
      return;
    }

    const timer = window.setTimeout(expire, delay);
    return () => window.clearTimeout(timer);
  }, [accessToken, clearAuth, expiresAt, navigate, user]);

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
