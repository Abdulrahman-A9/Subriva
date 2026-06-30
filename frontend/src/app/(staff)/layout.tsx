'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, ScanLine, Receipt, Dumbbell,
  LogOut, Building2, ChevronRight, Sun, Moon, Monitor,
  CalendarDays, FileText, ShoppingCart, Activity,
} from 'lucide-react';
import { AnnouncementBanner } from '@/components/ui/announcement-banner';
import { useTheme } from 'next-themes';
import { cn, getInitials } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useTenantStore } from '@/stores/tenant.store';
import { STAFF_ROLE_LABEL, ROLE_COLOR } from '@/lib/rbac';
import type { ReactNode } from 'react';

const ALL_NAV = [
  { href: '/staff',              label: 'الرئيسية',         icon: LayoutDashboard, exact: true },
  { href: '/staff/members',      label: 'الأعضاء',           icon: Users },
  { href: '/staff/attendance',   label: 'تسجيل الحضور',     icon: ScanLine },
  { href: '/staff/sessions',     label: 'جلسات التدريب',    icon: Dumbbell },
  { href: '/staff/classes',      label: 'الدروس الجماعية',  icon: CalendarDays },
  { href: '/staff/fitness',      label: 'القياسات',          icon: Activity },
  { href: '/staff/contracts',    label: 'العقود',            icon: FileText },
  { href: '/staff/pos',          label: 'نقطة البيع',        icon: ShoppingCart, cashierOnly: true },
  { href: '/staff/billing',      label: 'الفواتير',          icon: Receipt, cashierOnly: true },
];

export default function StaffLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, tokens, isAuthenticated, isGuest, fetchProfile, logout } = useAuthStore();
  const { tenant, fetchTenant } = useTenantStore();
  const { theme, setTheme } = useTheme();
  const [ready, setReady] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const { tokens: tok, isGuest: guest, isAuthenticated: authed } = useAuthStore.getState();
        if (!tok) { router.replace('/login'); return; }
        if (guest) {
          const role = useAuthStore.getState().user?.role;
          if (role && role !== 'TENANT_STAFF') {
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
        if (role && role !== 'TENANT_STAFF') {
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

  const staffRole = (user?.preferences?.staff_role as string) ?? 'TRAINER';
  const navItems = ALL_NAV.filter(n => !n.cashierOnly || staffRole === 'CASHIER');

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 68 : 220 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="relative flex h-screen flex-col border-l border-border bg-card shadow-xl z-30"
      >
        {/* Brand */}
        <div className="flex h-16 items-center gap-3 px-4 border-b border-border overflow-hidden">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Building2 size={16} className="text-white" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}
                className="font-bold text-sm text-foreground truncate"
              >
                {tenant?.name ?? 'النادي'}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Staff identity */}
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="mx-3 mt-3 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 p-3"
            >
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                  {user ? getInitials(user.full_name) : '؟'}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">{user?.full_name}</p>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-200 dark:bg-blue-800 text-blue-700 dark:text-blue-300 font-medium">
                    {STAFF_ROLE_LABEL[staffRole] ?? staffRole}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
          {navItems.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link key={href} href={href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <Icon size={18} className="shrink-0" />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="truncate">
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-border p-2 space-y-1">
          <button onClick={cycleTheme}
            className={cn('flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted transition-colors')}>
            <ThemeIcon size={16} className="shrink-0" />
            {!collapsed && <span>المظهر</span>}
          </button>
          <button
            onClick={async () => { await logout(); router.replace('/login'); }}
            className="flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut size={16} className="shrink-0" />
            {!collapsed && <span>تسجيل الخروج</span>}
          </button>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(c => !c)}
          className="absolute -left-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground shadow-sm transition-colors z-10"
        >
          <ChevronRight size={12} className={cn('transition-transform', collapsed ? '' : 'rotate-180')} />
        </button>
      </motion.aside>

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {isGuest && (
          <div className="shrink-0 bg-blue-500/15 border-b border-blue-500/30 px-4 py-1.5 text-xs text-center text-blue-600 dark:text-blue-400 font-medium">
            وضع العرض التجريبي — موظف / مدرب · البيانات وهمية
          </div>
        )}
        <main className="flex-1 overflow-y-auto p-6">
          <AnnouncementBanner audience="STAFF" />
          {children}
        </main>
      </div>
    </div>
  );
}
