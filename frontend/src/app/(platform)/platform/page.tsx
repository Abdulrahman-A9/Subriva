'use client';

import { motion } from 'framer-motion';
import {
  Building2, Users, TrendingUp, DollarSign,
  Activity, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import {
  MOCK_PLATFORM_STATS, MOCK_MRR_CHART, MOCK_PLAN_DISTRIBUTION, MOCK_TENANTS,
} from '@/lib/mock-data';

type Stat = { label: string; value: string | number; sub?: string; icon: React.ElementType; color: string; trend?: number };

function StatCard({ label, value, sub, icon: Icon, color, trend }: Stat) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border bg-card p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center shrink-0', color)}>
          <Icon size={19} className="text-white" />
        </div>
        {trend !== undefined && (
          <span className={cn('flex items-center gap-0.5 text-xs font-semibold', trend >= 0 ? 'text-emerald-600' : 'text-red-500')}>
            {trend >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="mt-3 text-2xl font-bold text-foreground">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </motion.div>
  );
}

const STATUS_COLOR: Record<string, string> = {
  ACTIVE:    'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400',
  TRIAL:     'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400',
  SUSPENDED: 'bg-red-100 dark:bg-red-900/40 text-red-600',
};
const STATUS_LABEL: Record<string, string> = { ACTIVE: 'نشط', TRIAL: 'تجريبي', SUSPENDED: 'موقوف' };

export default function PlatformHome() {
  const { isGuest } = useAuthStore();

  const { data: analyticsData } = useQuery({
    queryKey: ['platform-analytics'],
    queryFn:  () => apiClient.platform.analytics(),
    staleTime: 60_000,
    enabled: !isGuest,
  });

  const { data: tenantsData } = useQuery({
    queryKey: ['platform-tenants-list'],
    queryFn:  () => apiClient.platform.tenants({ page_size: '10' }),
    staleTime: 60_000,
    enabled: !isGuest,
  });

  // Resolve real vs mock
  type AnalyticsData = { success: boolean; data: { tenants: Record<string, number>; subscriptions: Record<string, number>; by_plan: { plan__name: string; count: number }[] } };
  const analytics = isGuest ? null : (analyticsData as AnalyticsData | undefined);
  const tenantStats = analytics?.data?.tenants;
  const byPlan = analytics?.data?.by_plan ?? [];

  const s = MOCK_PLATFORM_STATS;
  const totalTenants = tenantStats?.total ?? s.total_tenants;
  const activeTenants = tenantStats?.active ?? s.active_tenants;
  const trialTenants  = tenantStats?.trial  ?? s.trial_tenants;

  type TenantItem = Record<string, unknown>;
  const tenantsResults: TenantItem[] = isGuest
    ? (MOCK_TENANTS as unknown as TenantItem[])
    : ((tenantsData as { results?: TenantItem[] } | undefined)?.results ?? []);
  const recentTenants = tenantsResults.slice(0, 6);

  const BAR_MAX = Math.max(...MOCK_MRR_CHART.map(d => d.mrr), 1);

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">لوحة تحكم المنصة</h1>
        <p className="text-sm text-muted-foreground mt-0.5">نظرة عامة على AtlasCore SaaS</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="إجمالي الأندية" value={totalTenants} sub={`${trialTenants} تجريبي`} icon={Building2} color="bg-amber-500" />
        <StatCard label="MRR" value={isGuest ? `${s.mrr.toLocaleString('ar-SA')} ر.س` : '—'} icon={DollarSign} color="bg-emerald-500" trend={isGuest ? s.mrr_growth : undefined} />
        <StatCard label="الأندية النشطة" value={activeTenants} icon={Users} color="bg-blue-500" />
        <StatCard label="وقت التشغيل" value={isGuest ? `${s.platform_uptime}%` : '—'} sub="آخر 30 يوماً" icon={Activity} color="bg-violet-500" />
      </div>

      {/* MRR Chart + Plan Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="lg:col-span-2 rounded-2xl border border-border bg-card p-5"
        >
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <TrendingUp size={16} className="text-amber-500" />
              تطور MRR
            </h3>
            {isGuest && <span className="text-sm font-bold text-emerald-600">+{s.mrr_growth}% هذا الشهر</span>}
          </div>
          <div className="flex items-end gap-2 h-36">
            {MOCK_MRR_CHART.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[9px] text-muted-foreground">{d.mrr >= 1000 ? `${(d.mrr/1000).toFixed(1)}k` : d.mrr}</span>
                <div
                  className={cn('w-full rounded-t-lg transition-all', i === MOCK_MRR_CHART.length - 1 ? 'bg-amber-500' : 'bg-amber-200 dark:bg-amber-800')}
                  style={{ height: `${(d.mrr / BAR_MAX) * 100}%` }}
                />
                <span className="text-[9px] text-muted-foreground text-center leading-tight">{d.month}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-2xl border border-border bg-card p-5"
        >
          <h3 className="font-semibold text-foreground mb-4">توزيع الباقات</h3>
          <div className="space-y-3">
            {(isGuest ? MOCK_PLAN_DISTRIBUTION : byPlan.map(p => ({ name: p.plan__name, count: p.count, revenue: 0, color: '#f59e0b' }))).map(p => (
              <div key={p.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-foreground font-medium">{p.name}</span>
                  <span className="text-muted-foreground">{p.count} نادي</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-2 rounded-full transition-all"
                    style={{ width: `${(p.count / Math.max(totalTenants, 1)) * 100}%`, backgroundColor: (p as Record<string, unknown>).color as string ?? '#f59e0b' }}
                  />
                </div>
              </div>
            ))}
          </div>
          {isGuest && (
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground">ARR المتوقع</p>
              <p className="text-lg font-bold text-foreground">{s.arr.toLocaleString('ar-SA')} <span className="text-sm font-normal text-muted-foreground">ر.س</span></p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Recent Tenants */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="rounded-2xl border border-border bg-card overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <Building2 size={16} className="text-muted-foreground" />
            الأندية المسجلة
          </h3>
          <a href="/platform/tenants" className="text-sm text-amber-600 hover:underline">عرض الكل</a>
        </div>
        <div className="divide-y divide-border">
          {recentTenants.map((t, i) => {
            const name = t.name as string ?? '—';
            const city = t.city as string ?? '';
            const plan = (t.plan_name ?? (t as Record<string, unknown>).plan) as string ?? '—';
            const status = t.status as string ?? 'ACTIVE';
            return (
              <motion.div
                key={(t.id as string) ?? i}
                initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}
                className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr] gap-2 md:gap-4 px-6 py-3 items-center hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center text-xs font-bold text-amber-600 shrink-0">
                    {name[0]}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{name}</p>
                    <p className="text-xs text-muted-foreground">{city}</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{plan}</p>
                <span className={cn('inline-flex w-fit px-2 py-0.5 rounded-full text-[11px] font-medium', STATUS_COLOR[status] ?? STATUS_COLOR.ACTIVE)}>
                  {STATUS_LABEL[status] ?? status}
                </span>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
