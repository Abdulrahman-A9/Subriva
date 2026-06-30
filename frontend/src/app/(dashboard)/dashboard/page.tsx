'use client';

import { useQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import React, { memo } from 'react';
import { Users, CreditCard, TrendingUp, AlertCircle, AlertTriangle, Clock, CalendarCheck } from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import {
  MOCK_BILLING_SUMMARY,
  MOCK_MEMBERS,
  MOCK_MEMBERSHIPS,
  MOCK_REVENUE_CHART,
  MOCK_ATTENDANCE_WEEK,
} from '@/lib/mock-data';
import type { ExpiringMembership } from '@atlascore/shared';

// â”€â”€ Lazy-load recharts (saves ~240KB from initial bundle) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const ChartSkeleton = ({ height }: { height: number }) => (
  <div className="rounded-lg bg-muted/30 animate-pulse" style={{ height }} />
);

const RevenueAreaChart = dynamic(
  () => import('@/components/charts/DashboardCharts').then(m => m.RevenueAreaChart),
  { ssr: false, loading: () => <ChartSkeleton height={220} /> }
);
const AttendanceBarChart = dynamic(
  () => import('@/components/charts/DashboardCharts').then(m => m.AttendanceBarChart),
  { ssr: false, loading: () => <ChartSkeleton height={200} /> }
);

const StatCard = memo(function StatCard({
  title, value, icon: Icon, sub,
}: {
  title: string; value: string | number; icon: React.ElementType; sub?: string;
}) {
  return (
    <div className="card-hover rounded-xl border border-border bg-card p-5 flex gap-4 items-start">
      <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
        <Icon size={20} className="text-primary" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground truncate">{title}</p>
        <p className="mt-0.5 text-2xl font-bold text-foreground">{value}</p>
        {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
});

const ARABIC_MONTHS = [
  'يناير','فبراير','مارس','أبريل','مايو','يونيو',
  'يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر',
];

export default function DashboardPage() {
  const { isGuest } = useAuthStore();

  // â”€â”€ Real data: dashboard summary (members + billing + attendance + expiring)
  const { data: summary, isLoading } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => isGuest ? Promise.resolve(null) : apiClient.reports.summary().then(r => r.data),
    staleTime: 30_000,
  });

  // â”€â”€ Real data: revenue chart
  const { data: revenuePoints } = useQuery({
    queryKey: ['reports-revenue'],
    queryFn: () => isGuest ? Promise.resolve(null) : apiClient.reports.revenue().then(r => r.data),
    staleTime: 60_000,
  });

  // â”€â”€ Stats (real or mock for guest)
  const stats = summary
    ? {
        total:       summary.members.total,
        active:      summary.members.active,
        newMonth:    summary.members.new_this_month,
        revenue:     summary.billing.revenue_this_month,
        pending:     summary.billing.pending_invoices_count,
        overdue:     summary.billing.overdue_invoices_count,
        todayChecks: summary.attendance.today,
      }
    : {
        total:       MOCK_MEMBERS.length,
        active:      MOCK_MEMBERS.filter(m => m.status === 'ACTIVE').length,
        newMonth:    2,
        revenue:     MOCK_BILLING_SUMMARY.total_revenue_this_month,
        pending:     MOCK_BILLING_SUMMARY.pending_invoices_count,
        overdue:     MOCK_BILLING_SUMMARY.overdue_count,
        todayChecks: 0,
      };

  // â”€â”€ Expiring memberships
  const expiring: ExpiringMembership[] = summary?.expiring_memberships
    ?? (isGuest
      ? MOCK_MEMBERSHIPS
          .filter(m => m.status === 'ACTIVE' && m.days_remaining <= 14)
          .map(m => ({
            id: m.id, member_id: m.member, member_name: m.member_name,
            plan_name: m.plan_name, end_date: m.end_date,
            days_remaining: m.days_remaining, status: m.status,
          }))
      : []);

  // â”€â”€ Revenue chart data
  const revenueChart = revenuePoints?.length
    ? revenuePoints.map(r => ({
        name: ARABIC_MONTHS[Number(r.month.split('-')[1]) - 1] ?? r.month,
        revenue: r.revenue,
      }))
    : (isGuest ? MOCK_REVENUE_CHART : []);

  // â”€â”€ Weekly attendance chart data
  const attendanceChart = summary?.attendance.week
    ?? (isGuest ? MOCK_ATTENDANCE_WEEK : []);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">لوحة التحكم</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {isLoading ? 'جارٍ تحميل البيانات...' : 'مرحباً! إليك ملخص اليوم.'}
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="إجمالي الأعضاء"  value={stats.total}   icon={Users}          sub={`${stats.active} نشط · ${stats.newMonth} جديد هذا الشهر`} />
        <StatCard title="إيرادات الشهر"   value={formatCurrency(stats.revenue)} icon={TrendingUp} />
        <StatCard title="الحضور اليوم"    value={stats.todayChecks} icon={CalendarCheck} />
        <StatCard title="فواتير متأخرة"   value={stats.overdue} icon={AlertCircle} sub={`${stats.pending} معلقة`} />
      </div>

      {/* Expiring memberships alert */}
      {expiring.length > 0 && (
        <div className="rounded-xl border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/30 p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-orange-500" />
            <h3 className="text-sm font-semibold text-orange-700 dark:text-orange-400">
              {expiring.length} اشتراك ينتهي خلال 14 يوماً
            </h3>
          </div>
          <div className="space-y-2">
            {expiring.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-lg bg-white/60 dark:bg-white/5 px-3 py-2">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-full bg-orange-200 dark:bg-orange-800 flex items-center justify-center text-[10px] font-bold text-orange-700 dark:text-orange-300">
                    {m.member_name?.[0]}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-foreground">{m.member_name}</p>
                    <p className="text-[11px] text-muted-foreground">{m.plan_name}</p>
                  </div>
                </div>
                <span className={cn(
                  'flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                  m.days_remaining <= 3
                    ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
                    : 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400',
                )}>
                  <Clock size={9} />
                  {m.days_remaining} يوم
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Revenue chart */}
      {revenueChart.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-semibold text-foreground mb-4">الإيرادات الشهرية</h2>
          <RevenueAreaChart data={revenueChart} />
        </div>
      )}

      {/* Attendance chart */}
      {attendanceChart.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-semibold text-foreground mb-4">الحضور الأسبوعي</h2>
          <AttendanceBarChart data={attendanceChart} />
        </div>
      )}
    </div>
  );
}
