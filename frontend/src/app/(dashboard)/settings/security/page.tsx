'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Smartphone, Monitor, Tablet, Globe, ShieldAlert, LogOut, Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';

// ─── Device icon helper ────────────────────────────────────────────────────────
function DeviceIcon({ type }: { type: string }) {
  const t = type?.toLowerCase();
  if (t?.includes('mobile') || t?.includes('phone')) return <Smartphone size={18} className="text-primary" />;
  if (t?.includes('tablet'))                           return <Tablet     size={18} className="text-primary" />;
  if (t?.includes('desktop') || t?.includes('pc'))    return <Monitor    size={18} className="text-primary" />;
  return <Globe size={18} className="text-muted-foreground" />;
}

// ─── Session row ──────────────────────────────────────────────────────────────
function SessionRow({
  session,
  onRevoke,
  isRevoking,
}: {
  session: {
    id: string;
    device_type: string;
    device_name: string;
    browser: string;
    os: string;
    created_at: string;
    last_active_at: string;
    is_current: boolean;
  };
  onRevoke: (id: string) => void;
  isRevoking: boolean;
}) {
  const lastActive = formatDistanceToNow(new Date(session.last_active_at), {
    addSuffix: true,
    locale: ar,
  });

  return (
    <div className={cn(
      'flex items-center justify-between gap-4 p-4 rounded-xl border transition-colors',
      session.is_current
        ? 'border-primary/30 bg-primary/5'
        : 'border-border bg-card hover:bg-muted/30',
    )}>
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-muted">
          <DeviceIcon type={session.device_type} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-foreground truncate">
              {session.device_name || `${session.browser} على ${session.os}`}
            </span>
            {session.is_current && (
              <span className="text-[10px] font-semibold uppercase tracking-wide bg-primary text-primary-foreground px-1.5 py-0.5 rounded">
                الجلسة الحالية
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {session.browser} · {session.os} · آخر نشاط {lastActive}
          </p>
        </div>
      </div>

      {!session.is_current && (
        <button
          onClick={() => onRevoke(session.id)}
          disabled={isRevoking}
          className="flex-shrink-0 flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isRevoking ? <Loader2 size={12} className="animate-spin" /> : <LogOut size={12} />}
          إلغاء
        </button>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function SecurityPage() {
  const qc = useQueryClient();

  const { data: sessions, isLoading } = useQuery({
    queryKey: ['device-sessions'],
    queryFn: () => apiClient.sessions.list(),
    staleTime: 30_000,
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => apiClient.sessions.revoke(id),
    onSuccess: () => {
      toast.success('تم إلغاء الجلسة');
      qc.invalidateQueries({ queryKey: ['device-sessions'] });
    },
    onError: () => toast.error('فشل إلغاء الجلسة'),
  });

  const revokeAllMutation = useMutation({
    mutationFn: () => apiClient.sessions.revokeAll(),
    onSuccess: () => {
      toast.success('تم إلغاء جميع الجلسات الأخرى');
      qc.invalidateQueries({ queryKey: ['device-sessions'] });
    },
    onError: () => toast.error('فشل إلغاء الجلسات'),
  });

  const otherSessions = sessions?.filter((s) => !s.is_current) ?? [];

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">الأمان والجلسات</h1>
        <p className="text-sm text-muted-foreground">
          إدارة الأجهزة المسجّلة وجلسات الدخول النشطة
        </p>
      </div>

      {/* Sessions list */}
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-foreground flex items-center gap-2">
            <ShieldAlert size={16} className="text-primary" />
            الجلسات النشطة
            {sessions && (
              <span className="text-xs text-muted-foreground font-normal">
                ({sessions.length})
              </span>
            )}
          </h2>

          {otherSessions.length > 0 && (
            <button
              onClick={() => revokeAllMutation.mutate()}
              disabled={revokeAllMutation.isPending}
              className="flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {revokeAllMutation.isPending
                ? <Loader2 size={12} className="animate-spin" />
                : <LogOut size={12} />}
              إلغاء كل الجلسات الأخرى
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <span className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        ) : sessions?.length ? (
          <div className="space-y-3">
            {sessions.map((session) => (
              <SessionRow
                key={session.id}
                session={session}
                onRevoke={(id) => revokeMutation.mutate(id)}
                isRevoking={revokeMutation.isPending && revokeMutation.variables === session.id}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-8">
            لا توجد جلسات نشطة
          </p>
        )}
      </section>

      {/* Security tips */}
      <section className="rounded-xl border border-border bg-muted/30 p-5 space-y-2 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">نصائح أمنية</p>
        <ul className="list-disc list-inside space-y-1">
          <li>إذا لاحظت جلسة غير مألوفة، ألغِها فوراً وغيّر كلمة المرور.</li>
          <li>فعّل المصادقة الثنائية (2FA) لحماية إضافية.</li>
          <li>لا تشارك بيانات تسجيل الدخول مع أي شخص.</li>
        </ul>
      </section>
    </div>
  );
}
