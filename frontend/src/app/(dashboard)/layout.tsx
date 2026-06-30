'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { GlobalSearch } from '@/components/layout/global-search';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { useAuthStore } from '@/stores/auth.store';
import { getDashboardRoute } from '@/lib/rbac';
import { useTenantStore } from '@/stores/tenant.store';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, fetchProfile, tokens, isGuest } = useAuthStore();
  const { fetchTenant } = useTenantStore();
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      try {
        // Read latest state (avoids stale closure)
        const { tokens: tok, isGuest: guest, isAuthenticated: authed } = useAuthStore.getState();

        if (!tok) {
          router.replace('/login');
          return;
        }

        // Ensure auth cookie is present
        document.cookie = 'atlas_auth=1; path=/; max-age=604800; SameSite=Lax';

        if (guest) {
          const role = useAuthStore.getState().user?.role;
          if (role && role !== 'TENANT_ADMIN' && role !== 'PLATFORM_ADMIN') {
            router.replace(getDashboardRoute(role));
            return;
          }
          if (!cancelled) setReady(true);
          return;
        }

        if (!authed) {
          await fetchProfile();
        }
        await fetchTenant();

        const role = useAuthStore.getState().user?.role;
        if (role && role !== 'TENANT_ADMIN' && role !== 'PLATFORM_ADMIN') {
          router.replace(getDashboardRoute(role));
          return;
        }

        if (!cancelled) setReady(true);
      } catch {
        // Fallback: show the page rather than infinite spinner
        if (!cancelled) setReady(true);
      }
    };

    init();

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        {/* Guest mode banner */}
        {isGuest && (
          <div className="shrink-0 bg-warning/15 border-b border-warning/30 px-4 py-2 text-xs text-center text-warning font-medium">
            ⚠️ وضع العرض التجريبي — البيانات وهمية ولا تتصل بـ backend
          </div>
        )}
        <main className="flex-1 overflow-y-auto p-6">
          <Breadcrumbs />
          {children}
        </main>
      </div>
      <GlobalSearch />
    </div>
  );
}
