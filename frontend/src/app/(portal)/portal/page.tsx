'use client';

import { motion } from 'framer-motion';
import { CalendarDays, TrendingUp, Flame, RefreshCcw, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { MOCK_PORTAL_MEMBERSHIP, MOCK_PORTAL_STATS, MOCK_PORTAL_ATTENDANCE } from '@/lib/mock-data';
import type { AttendanceRecord } from '@atlascore/shared';

function StatChip({ label, value, icon: Icon }: { label: string; value: number | string; icon: React.ElementType }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl bg-card border border-border px-5 py-4 flex-1 min-w-[90px]">
      <Icon size={18} className="text-emerald-500" />
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-[11px] text-muted-foreground text-center">{label}</p>
    </div>
  );
}

export default function PortalHome() {
  const { user, isGuest } = useAuthStore();

  const { data: meData } = useQuery({
    queryKey: ['portal-me'],
    queryFn:  () => apiClient.members.me(),
    staleTime: 60_000,
    refetchInterval: 120_000,
    enabled: !isGuest,
  });

  // Merge real or mock
  const membership     = isGuest ? MOCK_PORTAL_MEMBERSHIP       : (meData?.active_membership ?? MOCK_PORTAL_MEMBERSHIP);
  const stats          = isGuest ? MOCK_PORTAL_STATS            : (meData?.stats ?? MOCK_PORTAL_STATS);
  const recents: AttendanceRecord[] = isGuest
    ? (MOCK_PORTAL_ATTENDANCE as unknown as AttendanceRecord[]).slice(0, 4)
    : (meData?.recent_attendance ?? []).slice(0, 4);

  const daysRemaining = (membership as Record<string, unknown>).days_remaining as number ?? 0;
  const daysRatio     = Math.max(0, Math.min(1, daysRemaining / 30));
  const planName      = (membership as Record<string, unknown>).plan_name as string ?? '—';
  const status        = (membership as Record<string, unknown>).status as string ?? 'INACTIVE';
  const pricePaid     = (membership as Record<string, unknown>).price_paid as number ?? 0;
  const currency      = (membership as Record<string, unknown>).currency as string ?? '';
  const startDate     = (membership as Record<string, unknown>).start_date as string ?? '';
  const endDate       = (membership as Record<string, unknown>).end_date as string ?? '';

  const statusColor = status === 'ACTIVE' ? 'text-emerald-400' : 'text-red-400';

  return (
    <div className="space-y-6">
      {/* Subscription card */}
      <motion.div
        initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 p-6 text-white shadow-xl"
      >
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, #fff 0%, transparent 60%)' }} />
        <div className="relative z-10 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
          {/* QR */}
          <div className="shrink-0 rounded-2xl overflow-hidden border-2 border-white/30 shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=MEMBER-${user?.id ?? 'm1'}-AtlasCore&color=065f46&bgcolor=ffffff`}
              alt="QR Code"
              width={100} height={100}
              className="block"
            />
          </div>
          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className="text-white/80 text-sm mb-1">{user?.full_name}</p>
            <h2 className="text-xl font-bold">{planName}</h2>
            <p className={cn('text-sm font-medium mt-1', statusColor)}>
              {status === 'ACTIVE' ? '● نشط' : '● منتهي'}
            </p>
            <div className="mt-3 space-y-1">
              <div className="flex justify-between text-xs text-white/80">
                <span>{daysRemaining} يوم متبقي</span>
                {startDate && endDate && (
                  <span>{new Date(startDate).toLocaleDateString('ar-SA')} â†گ {new Date(endDate).toLocaleDateString('ar-SA')}</span>
                )}
              </div>
              <div className="h-2 rounded-full bg-white/20">
                <div className="h-2 rounded-full bg-white transition-all" style={{ width: `${daysRatio * 100}%` }} />
              </div>
            </div>
          </div>
          {/* Price */}
          <div className="text-right shrink-0">
            <p className="text-2xl font-bold">{pricePaid}</p>
            <p className="text-white/70 text-xs">{currency} / شهر</p>
          </div>
        </div>
        <button
          onClick={() => toast.info('في وضع العرض التجريبي — لا يمكن تجديد الاشتراك')}
          className="mt-4 flex items-center gap-2 rounded-xl bg-white/20 hover:bg-white/30 px-4 py-2 text-sm font-medium text-white transition-colors"
        >
          <RefreshCcw size={14} />
          تجديد اشتراكي
        </button>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
        className="flex gap-3"
      >
        <StatChip label="زيارات هذا الشهر" value={stats.visits_this_month} icon={CalendarDays} />
        <StatChip label="إجمالي الزيارات" value={stats.total_visits} icon={TrendingUp} />
        <StatChip label="أيام متتالية" value={stats.active_streak} icon={Flame} />
      </motion.div>

      {/* Recent visits */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="rounded-2xl border border-border bg-card overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-500" />
            آخر الزيارات
          </h3>
          <a href="/portal/attendance" className="text-sm text-emerald-600 hover:underline">عرض الكل</a>
        </div>
        <div className="divide-y divide-border">
          {recents.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">لا توجد زيارات بعد</p>
          )}
          {recents.map((a, i) => (
            <div key={a.id ?? i} className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {new Date(a.check_in_at).toLocaleDateString('ar-SA', { weekday: 'short', month: 'short', day: 'numeric' })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(a.check_in_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                  {a.check_out_at && ` — ${new Date(a.check_out_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}`}
                </p>
              </div>
              {a.duration_minutes != null && (
                <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 font-medium">
                  {a.duration_minutes} دقيقة
                </span>
              )}
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
