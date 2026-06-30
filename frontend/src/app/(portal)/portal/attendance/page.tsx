'use client';

import { motion } from 'framer-motion';
import { CalendarDays } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { MOCK_PORTAL_ATTENDANCE, MOCK_PORTAL_STATS } from '@/lib/mock-data';
import type { AttendanceRecord } from '@atlascore/shared';

const METHOD_LABEL: Record<string, string> = { MANUAL: 'يدوي', QR_CODE: 'QR', QR: 'QR', CARD: 'بطاقة', APP: 'تطبيق' };
const METHOD_COLOR: Record<string, string> = {
  MANUAL: 'bg-gray-100 dark:bg-gray-800 text-gray-600',
  QR_CODE: 'bg-blue-100 dark:bg-blue-900/40 text-blue-600',
  QR: 'bg-blue-100 dark:bg-blue-900/40 text-blue-600',
  CARD: 'bg-violet-100 dark:bg-violet-900/40 text-violet-600',
  APP: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600',
};

export default function PortalAttendance() {
  const { isGuest } = useAuthStore();

  const { data: meData } = useQuery({
    queryKey: ['portal-me'],
    queryFn:  () => apiClient.members.me(),
    staleTime: 60_000,
    enabled: !isGuest,
  });

  const stats = isGuest ? MOCK_PORTAL_STATS : (meData?.stats ?? MOCK_PORTAL_STATS);
  const attendance: AttendanceRecord[] = isGuest
    ? (MOCK_PORTAL_ATTENDANCE as unknown as AttendanceRecord[])
    : (meData?.recent_attendance ?? []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
          <CalendarDays size={20} className="text-emerald-500" />
          سجل حضوري
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">تاريخ زياراتك للنادي</p>
      </div>

      {/* Monthly summary */}
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-3 gap-3"
      >
        {[
          { label: 'هذا الشهر', value: stats.visits_this_month },
          { label: 'إجمالي الزيارات', value: stats.total_visits },
          { label: 'تتالي حالي', value: `${stats.active_streak} أيام` },
        ].map(item => (
          <div key={item.label} className="rounded-2xl border border-border bg-card p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{item.value}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{item.label}</p>
          </div>
        ))}
      </motion.div>

      {/* Attendance table */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="rounded-2xl border border-border bg-card overflow-hidden"
      >
        <div className="hidden sm:grid grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-4 px-5 py-3 text-xs font-medium text-muted-foreground border-b border-border bg-muted/30">
          <span>التاريخ</span><span>وقت الدخول</span><span>وقت الخروج</span><span>المدة</span><span>الطريقة</span>
        </div>
        <div className="divide-y divide-border">
          {attendance.length === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">لا توجد زيارات مسجلة</p>
          )}
          {attendance.map((a, i) => (
            <motion.div
              key={a.id ?? i}
              initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
              className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-1 sm:gap-4 px-5 py-3 items-center hover:bg-muted/30 transition-colors"
            >
              <p className="text-sm font-medium text-foreground">
                {new Date(a.check_in_at).toLocaleDateString('ar-SA', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
              </p>
              <p className="text-sm text-muted-foreground">
                {new Date(a.check_in_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
              </p>
              <p className="text-sm text-muted-foreground">
                {a.check_out_at ? new Date(a.check_out_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) : '—'}
              </p>
              <p className="text-sm text-muted-foreground">
                {a.duration_minutes != null ? `${a.duration_minutes} د` : '—'}
              </p>
              <span className={cn('inline-flex w-fit px-2 py-0.5 rounded-full text-[11px] font-medium', METHOD_COLOR[a.method ?? 'MANUAL'] ?? METHOD_COLOR.MANUAL)}>
                {METHOD_LABEL[a.method ?? 'MANUAL'] ?? 'يدوي'}
              </span>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
