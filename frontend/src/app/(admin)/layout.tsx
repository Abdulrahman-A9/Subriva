'use client';

import { useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3, Building2, Users, Globe, Settings, ShieldCheck,
  LayoutDashboard, ChevronRight, Lock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';

const ADMIN_NAV = [
  { href: '/admin',         label: 'نظرة عامة',     icon: LayoutDashboard, exact: true },
  { href: '/admin/gyms',    label: 'النوادي',        icon: Building2 },
  { href: '/admin/users',   label: 'المستخدمون',     icon: Users },
  { href: '/admin/plans',   label: 'الباقات',        icon: Globe },
  { href: '/admin/settings',label: 'إعدادات المنصة', icon: Settings },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user } = useAuthStore();
  const router    = useRouter();
  const pathname  = usePathname();

  useEffect(() => {
    if (user && user.role !== 'PLATFORM_ADMIN') {
      router.replace('/dashboard');
    }
  }, [user, router]);

  if (!user || user.role !== 'PLATFORM_ADMIN') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
            <Lock size={28} className="text-destructive" />
          </div>
          <p className="font-semibold text-foreground">صلاحية مرفوضة</p>
          <p className="text-sm text-muted-foreground">هذه الصفحة مخصصة لمسؤولي المنصة فقط</p>
          <Link href="/dashboard" className="text-sm text-primary underline">العودة للداشبورد</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-card px-6 shadow-sm">
        <div className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-primary" />
          <span className="font-bold text-sm text-foreground">SubRive Platform Admin</span>
        </div>
        <ChevronRight size={14} className="text-muted-foreground rotate-180" />
        <span className="text-sm text-muted-foreground">
          {ADMIN_NAV.find(n => n.exact ? pathname === n.href : pathname.startsWith(n.href))?.label ?? 'إدارة'}
        </span>
        <div className="flex-1" />
        <Link
          href="/dashboard"
          className="text-xs text-muted-foreground hover:text-foreground transition-colors border border-border rounded-lg px-3 py-1"
        >
          ← الداشبورد
        </Link>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-56 min-h-[calc(100vh-3.5rem)] border-l border-border bg-card p-3 space-y-1">
          {ADMIN_NAV.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + '/');
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon size={16} />
                {label}
              </Link>
            );
          })}
        </aside>

        {/* Main content */}
        <main className="flex-1 p-6 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
