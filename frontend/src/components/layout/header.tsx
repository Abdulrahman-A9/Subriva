'use client';

import { Bell, Sun, Moon, Monitor, AlertTriangle, UserPlus, CreditCard, DollarSign, X, CheckCheck, Search, Info as InfoIcon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useAuthStore } from '@/stores/auth.store';
import { cn, getInitials } from '@/lib/utils';
import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { MOCK_NOTIFICATIONS, MOCK_ATTENDANCE } from '@/lib/mock-data';
import Link from 'next/link';
import type { Notification } from '@atlascore/shared';

// Map notification types (real API + mock legacy) → visual config
const TYPE_CONFIG: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  EXPIRING:   { icon: AlertTriangle, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-950/30' },
  OVERDUE:    { icon: CreditCard,    color: 'text-red-500',    bg: 'bg-red-50 dark:bg-red-950/30' },
  NEW_MEMBER: { icon: UserPlus,      color: 'text-green-500',  bg: 'bg-green-50 dark:bg-green-950/30' },
  PAYMENT:    { icon: DollarSign,    color: 'text-blue-500',   bg: 'bg-blue-50 dark:bg-blue-950/30' },
  WARNING:    { icon: AlertTriangle, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-950/30' },
  ALERT:      { icon: CreditCard,    color: 'text-red-500',    bg: 'bg-red-50 dark:bg-red-950/30' },
  BILLING:    { icon: DollarSign,    color: 'text-blue-500',   bg: 'bg-blue-50 dark:bg-blue-950/30' },
  INFO:       { icon: InfoIcon,      color: 'text-blue-400',   bg: 'bg-blue-50 dark:bg-blue-950/30' },
  SUCCESS:    { icon: UserPlus,      color: 'text-green-500',  bg: 'bg-green-50 dark:bg-green-950/30' },
  SECURITY:   { icon: AlertTriangle, color: 'text-red-600',    bg: 'bg-red-50 dark:bg-red-950/30' },
  SYSTEM:     { icon: InfoIcon,      color: 'text-muted-foreground', bg: 'bg-muted/40' },
};
const DEFAULT_TYPE_CONFIG = { icon: InfoIcon, color: 'text-muted-foreground', bg: 'bg-muted/40' };

// Unified shape consumed by the JSX
interface NormalizedNotif {
  id: string;
  type: string;
  body: string;
  href: string;
  time: string;
  is_read: boolean;
}

/** Normalize real API Notification or legacy mock shape into a unified interface. */
function normalizeNotif(n: Notification | (typeof MOCK_NOTIFICATIONS)[number]): NormalizedNotif {
  if ('notification_type' in n) {
    return {
      id:      n.id,
      type:    n.notification_type,
      body:    n.message,
      href:    (n.action_url as string | null) ?? '#',
      time:    n.created_at,
      is_read: n.is_read,
    };
  }
  return {
    id:      n.id,
    type:    n.type,
    body:    n.body,
    href:    n.href,
    time:    n.time,
    is_read: !!(n as Record<string, unknown>).read,
  };
}

export function Header() {
  const { user, isGuest } = useAuthStore();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const ref = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);

  const cycleTheme = () => {
    const order = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(theme ?? 'system') + 1) % order.length];
    setTheme(next);
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Real notifications — refetch every 60 s
  const { data: notifData } = useQuery({
    queryKey: ['header-notifications'],
    queryFn: () => apiClient.notifications.list(),
    staleTime: 30_000,
    refetchInterval: 60_000,
    enabled: !isGuest && !!user,
  });

  // Today's check-in count — refetch every 60 s
  const { data: todayAttData } = useQuery({
    queryKey: ['today-checkins', today],
    queryFn:  () => apiClient.members.attendanceList({ date: today, page_size: 200 }),
    staleTime: 30_000,
    refetchInterval: 60_000,
    enabled: !isGuest && !!user,
  });

  // Mark-all-read mutation
  const markAllReadMutation = useMutation({
    mutationFn: () => apiClient.notifications.markAllRead(),
    onSuccess:  () => {
      qc.invalidateQueries({ queryKey: ['header-notifications'] });
      setReadIds(new Set());
    },
  });

  // Normalise: real API or mock fallback for guests
  const rawNotifs = isGuest ? MOCK_NOTIFICATIONS : (notifData?.results ?? []);
  const notifications = (rawNotifs as (Notification | (typeof MOCK_NOTIFICATIONS)[number])[]).map(normalizeNotif);

  const unread = notifications.filter(n => !n.is_read && !readIds.has(n.id));

  // Today's check-in count
  const todayCheckIns = isGuest
    ? MOCK_ATTENDANCE.filter(a => a.check_in_at?.startsWith(today)).length
    : (todayAttData?.pagination?.count ?? todayAttData?.results?.length ?? 0);

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  const handleMarkAllRead = () => {
    if (isGuest) {
      setReadIds(new Set(notifications.map(n => n.id)));
    } else {
      markAllReadMutation.mutate();
    }
  };

  const handleNotifClick = (n: NormalizedNotif) => {
    setReadIds(prev => new Set([...prev, n.id]));
    if (!isGuest && !n.is_read) {
      apiClient.notifications.markRead(n.id).catch(() => {/* silent */});
    }
    setOpen(false);
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-card px-6 gap-4">
      <div className="flex-1" />

      {/* Quick stat */}
      <div className="hidden sm:flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
        <span className="h-2 w-2 rounded-full bg-green-500 shrink-0" />
        <span><span className="font-semibold text-foreground">{todayCheckIns}</span> حضور اليوم</span>
      </div>

      {/* Search trigger */}
      <button
        onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))}
        className="hidden sm:flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted transition-colors"
      >
        <Search size={13} />
        <span>بحث</span>
        <kbd className="rounded border border-border px-1 py-0.5 font-mono text-[10px] bg-background">Ctrl K</kbd>
      </button>

      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <button
          onClick={cycleTheme}
          className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          title="تغيير المظهر"
        >
          <ThemeIcon size={18} />
        </button>

        {/* Bell + dropdown */}
        <div className="relative" ref={ref}>
          <button
            onClick={() => setOpen(v => !v)}
            className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <Bell size={18} />
            {unread.length > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground leading-none">
                {unread.length}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute left-0 top-full mt-2 w-80 rounded-xl border border-border bg-card shadow-2xl z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <span className="text-sm font-semibold text-foreground">الإشعارات</span>
                <div className="flex items-center gap-2">
                  {unread.length > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <CheckCheck size={13} />
                      تحديد الكل كمقروء
                    </button>
                  )}
                  <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                    <X size={14} />
                  </button>
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-border">
                {notifications.length === 0 && (
                  <p className="py-8 text-center text-sm text-muted-foreground">لا توجد إشعارات</p>
                )}
                {notifications.map(n => {
                  const cfg = TYPE_CONFIG[n.type] ?? DEFAULT_TYPE_CONFIG;
                  const Icon = cfg.icon;
                  const isRead = n.is_read || readIds.has(n.id);
                  return (
                    <Link
                      key={n.id}
                      href={n.href}
                      onClick={() => handleNotifClick(n)}
                      className={cn(
                        'flex items-start gap-3 px-4 py-3 transition-colors',
                        isRead ? 'opacity-60 hover:bg-muted/40' : 'hover:bg-muted/60',
                      )}
                    >
                      <div className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full', cfg.bg)}>
                        <Icon size={15} className={cfg.color} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn('text-xs leading-snug', isRead ? 'text-muted-foreground' : 'text-foreground font-medium')}>
                          {n.body}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{new Date(n.time).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' })}</p>
                      </div>
                      {!isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                    </Link>
                  );
                })}
              </div>

              <div className="border-t border-border px-4 py-2.5 text-center">
                <button onClick={() => setOpen(false)} className="text-xs text-primary hover:underline">
                  عرض كل الإشعارات
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Avatar */}
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold select-none">
          {user ? getInitials(user.full_name) : '؟'}
        </div>
      </div>
    </header>
  );
}
