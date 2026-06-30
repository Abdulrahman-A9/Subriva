'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { Sun, Moon, Monitor, LogOut, LayoutDashboard, CalendarDays, Receipt, UserCircle, Building2, Dumbbell, BookOpen, FileText, Activity } from 'lucide-react';
import { AnnouncementBanner } from '@/components/ui/announcement-banner';
import { cn, getInitials } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useTenantStore } from '@/stores/tenant.store';
import type { ReactNode } from 'react';

const NAV = [
  { href: '/portal',             label: 'الرئيسية',  icon: LayoutDashboard, exact: true },
  { href: '/portal/attendance',  label: 'حضوري',     icon: CalendarDays },
  { href: '/portal/sessions',    label: 'جلساتي',    icon: Dumbbell },
  { href: '/portal/classes',     label: 'الدروس',    icon: BookOpen },
  { href: '/portal/fitness',     label: 'لياقتي',    icon: Activity },
  { href: '/portal/contracts',   label: 'عقودي',     icon: FileText },
  { href: '/portal/invoices',    label: 'فواتيري',   icon: Receipt },
  { href: '/portal/profile',     label: 'حسابي',     icon: UserCircle },
];

export default function PortalLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, tokens, isAuthenticated, isGuest, fetchProfile, logout } = useAuthStore();
  const { tenant, fetchTenant } = useTenantStore();
  const { theme, setTheme } = useTheme();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const { tokens: tok, isGuest: guest, isAuthenticated: authed } = useAuthStore.getState();
        if (!tok) { router.replace('/login'); return; }
        if (guest) {
          const role = useAuthStore.getState().user?.role;
          if (role && role !== 'TENANT_MEMBER') {
            const { getDashboardRoute } = await import('@/lib/rbac');
            router.replace(getDashboardRoute(role));
            return;
          }
          if (!cancelled) setReady(true);
          return;
        }
        if (!authed) await fetchProfile();
        await fetchTenant();
        const role = useAuthStore.getState().user?.role;
        if (role && role !== 'TENANT_MEMBER') {
          const { getDashboardRoute } = await import('@/lib/rbac');
          router.replace(getDashboardRoute(role));
          return;
        }
        if (!cancelled) setReady(true);
      } catch {
        if (!cancelled) setReady(true);
      }
    };
    init();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cycleTheme = () => {
    const order = ['light', 'dark', 'system'];
    setTheme(order[(order.indexOf(theme ?? 'system') + 1) % order.length]);
  };
  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  if (!ready) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="h-8 w-8 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {isGuest && (
        <div className="bg-emerald-500/15 border-b border-emerald-500/30 px-4 py-1.5 text-xs text-center text-emerald-600 dark:text-emerald-400 font-medium">
          وضع العرض التجريبي — بوابة العضو · البيانات وهمية
        </div>
      )}

      {/* Top navbar */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto max-w-4xl flex items-center justify-between gap-4 px-4 h-14">
          {/* Brand */}
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-emerald-600 flex items-center justify-center">
              <Building2 size={14} className="text-white" />
            </div>
            <span className="font-bold text-sm text-foreground hidden sm:block">{tenant?.name ?? 'النادي'}</span>
          </div>

          {/* Nav links — desktop */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map(({ href, label, icon: Icon, exact }) => {
              const active = exact ? pathname === href : pathname.startsWith(href);
              return (
                <Link key={href} href={href}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                    active ? 'bg-emerald-600 text-white' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <Icon size={15} />
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Right: avatar + theme + logout */}
          <div className="flex items-center gap-2">
            <button onClick={cycleTheme} className="rounded-lg p-2 text-muted-foreground hover:bg-muted transition-colors">
              <ThemeIcon size={16} />
            </button>
            <div className="h-7 w-7 rounded-full bg-emerald-600 flex items-center justify-center text-xs font-bold text-white">
              {user ? getInitials(user.full_name) : '؟'}
            </div>
            <span className="text-sm font-medium text-foreground hidden sm:block">{user?.full_name}</span>
            <button
              onClick={async () => { await logout(); router.replace('/login'); }}
              className="rounded-lg p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>

        {/* Mobile bottom nav */}
        <div className="flex md:hidden border-t border-border">
          {NAV.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link key={href} href={href}
                className={cn(
                  'flex-1 flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors',
                  active ? 'text-emerald-600' : 'text-muted-foreground',
                )}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-6">
        <AnnouncementBanner audience="MEMBERS" />
        {children}
      </main>
    </div>
  );
}
