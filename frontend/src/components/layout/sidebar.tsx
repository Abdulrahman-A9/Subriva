'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  ScanLine,
  Receipt,
  Settings,
  ChevronRight,
  LogOut,
  Building2,
  ShieldCheck,
  BarChart3,
  PackageCheck,
  BarChart2,
  UserCog,
  Dumbbell,
  Megaphone,
  Lock,
  Crown,
  Tag,
  CalendarDays,
  Globe,
  Store,
  MessageCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useTenantStore } from '@/stores/tenant.store';
import { usePlanStore } from '@/stores/plan.store';
import type { PlanFeature } from '@/lib/plans';

const NAV_ITEMS: {
  href: string;
  label: string;
  icon: React.ElementType;
  exact?: boolean;
  feature?: PlanFeature;
}[] = [
  { href: '/dashboard',         label: 'الرئيسية',   icon: LayoutDashboard, exact: true },
  { href: '/members',           label: 'الأعضاء',    icon: Users },
  { href: '/attendance',        label: 'الحضور',     icon: ScanLine,     feature: 'attendance' },
  { href: '/billing',           label: 'الفواتير',   icon: Receipt },
  { href: '/subscriptions',     label: 'الاشتراكات', icon: PackageCheck },
  { href: '/discounts',         label: 'الخصومات',   icon: Tag,          feature: 'billing' },
  { href: '/reports',           label: 'التقارير',   icon: BarChart2 },
  { href: '/sessions',          label: 'الجلسات',    icon: Dumbbell,     feature: 'sessions' },
  { href: '/classes',           label: 'الدروس',     icon: CalendarDays, feature: 'member_portal' },
  { href: '/pos',               label: 'نقطة البيع',   icon: Store },
  { href: '/team',              label: 'الموظفون',   icon: UserCog,      feature: 'staff_portal' },
  { href: '/announcements',     label: 'الإعلانات',  icon: Megaphone,    feature: 'announcements' },
  { href: '/chat',              label: 'المحادثات',  icon: MessageCircle },
  { href: '/settings',          label: 'الإعدادات',  icon: Settings },
  { href: '/settings/security', label: 'الأمان',     icon: ShieldCheck },
];

const PLATFORM_NAV_ITEMS = [
  { href: '/admin',       label: 'لوحة المنصة',    icon: BarChart3 },
  { href: '/admin/gyms',  label: 'إدارة النوادي',  icon: Building2 },
  { href: '/admin/users', label: 'المستخدمون',    icon: Users },
  { href: '/admin/plans', label: 'الباقات',        icon: Globe },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { logout, user } = useAuthStore();
  const { tenant } = useTenantStore();
  const { hasFeature, contract } = usePlanStore();

  return (
    <aside
      style={{ width: collapsed ? 68 : 240 }}
      className="relative flex h-screen flex-col border-l border-border bg-card shadow-xl z-30 transition-[width] duration-200 ease-in-out overflow-hidden"
    >
      {/* Logo / Brand */}
      <div className="flex h-16 items-center gap-3 px-4 border-b border-border overflow-hidden flex-shrink-0">
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
          <Building2 size={18} className="text-primary-foreground" />
        </div>
        <span
          className={cn(
            'font-bold text-sm text-foreground truncate transition-[opacity,max-width] duration-200',
            collapsed ? 'opacity-0 max-w-0 pointer-events-none' : 'opacity-100 max-w-[160px]'
          )}
        >
          {tenant?.name ?? 'SubRive'}
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon, exact, feature }) => {
          const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + '/');
          const locked = feature ? !hasFeature(feature) : false;
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? (locked ? `${label} — يتطلب ترقية` : label) : undefined}
              className={cn(
                'relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-100 group',
                active
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : locked
                    ? 'text-muted-foreground/50 hover:bg-muted hover:text-muted-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <Icon size={18} className="flex-shrink-0" />
              <span
                className={cn(
                  'flex-1 flex items-center justify-between transition-[opacity,max-width] duration-200 overflow-hidden whitespace-nowrap',
                  collapsed ? 'opacity-0 max-w-0 pointer-events-none' : 'opacity-100 max-w-[160px]'
                )}
              >
                <span>{label}</span>
                {locked && <Lock size={11} className="text-muted-foreground/50 flex-shrink-0" />}
              </span>
              {collapsed && locked && (
                <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-muted border border-border">
                  <Lock size={7} className="text-muted-foreground" />
                </span>
              )}
            </Link>
          );
        })}

        {/* SubRive.gym subscription link */}
        {!collapsed && (
          <div className="pt-2 pb-1">
            <div className="h-px bg-border/50" />
          </div>
        )}
        <Link
          href="/settings/subscription"
          title={collapsed ? 'اشتراك SubRive.Gym' : undefined}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-100',
            pathname.startsWith('/settings/subscription')
              ? 'bg-primary/10 text-primary'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
        >
          <Crown size={15} className="flex-shrink-0 text-amber-500" />
          <span
            className={cn(
              'flex-1 flex items-center justify-between transition-[opacity,max-width] duration-200 overflow-hidden whitespace-nowrap',
              collapsed ? 'opacity-0 max-w-0 pointer-events-none' : 'opacity-100 max-w-[160px]'
            )}
          >
            <span>SubRive.Gym</span>
            <span
              className="text-[10px] font-bold rounded-full px-1.5 py-0.5 flex-shrink-0"
              style={{ background: 'hsl(var(--primary)/0.15)', color: 'hsl(var(--primary))' }}
            >
              {contract.planId === 'basic' ? '🌱' : contract.planId === 'pro' ? '⚡' : contract.planId === 'elite' ? '👑' : '🏛️'}
            </span>
          </span>
        </Link>

        {/* Platform admin section */}
        {user?.role === 'PLATFORM_ADMIN' && (
          <>
            {!collapsed && (
              <p className="px-3 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                المنصة
              </p>
            )}
            {PLATFORM_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + '/');
              return (
                <Link
                  key={href}
                  href={href}
                  title={collapsed ? label : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-100',
                    active
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <Icon size={18} className="flex-shrink-0" />
                  <span
                    className={cn(
                      'transition-[opacity,max-width] duration-200 overflow-hidden whitespace-nowrap',
                      collapsed ? 'opacity-0 max-w-0 pointer-events-none' : 'opacity-100 max-w-[160px]'
                    )}
                  >
                    {label}
                  </span>
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* User + Logout */}
      <div className="border-t border-border p-3 space-y-1 flex-shrink-0">
        {user && !collapsed && (
          <div className="px-2 pb-2 overflow-hidden">
            <p className="text-xs font-medium text-foreground truncate">{user.full_name}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          </div>
        )}
        <button
          onClick={() => logout()}
          title={collapsed ? 'تسجيل الخروج' : undefined}
          className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors duration-100"
        >
          <LogOut size={16} className="flex-shrink-0" />
          <span
            className={cn(
              'transition-[opacity,max-width] duration-200 overflow-hidden whitespace-nowrap',
              collapsed ? 'opacity-0 max-w-0 pointer-events-none' : 'opacity-100 max-w-[160px]'
            )}
          >
            تسجيل الخروج
          </span>
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="absolute -left-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card shadow-md hover:bg-muted transition-colors"
      >
        <ChevronRight
          size={12}
          className={cn('transition-transform duration-200', collapsed ? 'rotate-180' : '')}
        />
      </button>
    </aside>
  );
}