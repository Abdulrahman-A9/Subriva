'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3, TrendingUp, Users, DollarSign, Building2,
  ArrowUpRight, ArrowDownRight, Wifi, Clock, CalendarCheck, Activity, ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import {
  MOCK_PLATFORM_STATS,
  MOCK_MRR_CHART,
  MOCK_PLAN_DISTRIBUTION,
  MOCK_TENANTS,
} from '@/lib/mock-data';

/* ── Constants ── */
const BAR_MAX_MRR   = Math.max(...MOCK_MRR_CHART.map(d => d.mrr));

const TENANT_GROWTH = [
  { month: 'أغسـ', count: 14 }, { month: 'سبتـ', count: 16 },
  { month: 'أكتـ', count: 17 }, { month: 'نوفـ', count: 19 },
  { month: 'ديسـ', count: 20 }, { month: 'يناـ', count: 22 },
  { month: 'فبرـ', count: 24 },
];
const BAR_MAX_TENANT = Math.max(...TENANT_GROWTH.map(d => d.count));

const FEATURE_USAGE = [
  { label: 'إدارة الأعضاء', pct: 100, color: '#8b5cf6' },
  { label: 'الفواتير',       pct: 96,  color: '#3b82f6' },
  { label: 'تسجيل الحضور',  pct: 88,  color: '#10b981' },
  { label: 'جلسات التدريب', pct: 71,  color: '#f59e0b' },
  { label: 'بوابة الأعضاء', pct: 62,  color: '#ec4899' },
  { label: 'الإعلانات',     pct: 54,  color: '#06b6d4' },
];

const churnRate      = ((MOCK_PLATFORM_STATS.churned_this_month / MOCK_PLATFORM_STATS.total_tenants) * 100).toFixed(1);
const avgMRRPerTenant = Math.round(MOCK_PLATFORM_STATS.mrr / MOCK_PLATFORM_STATS.active_tenants);

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  ACTIVE:    { label: 'نشط',      cls: 'bg-emerald-500/15 text-emerald-500' },
  TRIAL:     { label: 'تجريبي',   cls: 'bg-blue-500/15 text-blue-400' },
  SUSPENDED: { label: 'موقوف',    cls: 'bg-red-500/15 text-red-400' },
};

/* ── Small helpers ── */
function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-2xl border border-border bg-card p-5', className)}>
      {children}
    </div>
  );
}

function SectionTitle({ icon: Icon, label, color = 'text-amber-500' }: { icon: React.ElementType; label: string; color?: string }) {
  return (
    <h3 className={cn('font-semibold text-foreground flex items-center gap-2 mb-4', '')}>
      <Icon size={15} className={color} /> {label}
    </h3>
  );
}

type Period = '7d' | '30d' | '90d';

export default function PlatformAnalytics() {
  const [period, setPeriod] = useState<Period>('30d');
  const { isGuest } = useAuthStore();

  const { data: analyticsRaw } = useQuery({
    queryKey: ['platform-analytics'],
    queryFn:  () => apiClient.platform.analytics(),
    staleTime: 60_000,
    enabled:  !isGuest,
  });

  const { data: tenantsRaw } = useQuery({
    queryKey: ['platform-tenants-analytics'],
    queryFn:  () => apiClient.platform.tenants({ page_size: '100' }),
    staleTime: 60_000,
    enabled:  !isGuest,
  });

  type AnalyticsD = { tenants: Record<string, number>; subscriptions: Record<string, number>; by_plan: { plan__name: string; count: number }[] };
  const analyticsData = (analyticsRaw as { success: boolean; data: AnalyticsD } | undefined)?.data;
  const tenantStats = analyticsData?.tenants;
  const byPlan      = analyticsData?.by_plan ?? [];

  type TenantItem = Record<string, unknown>;
  const allTenants: TenantItem[] = isGuest
    ? (MOCK_TENANTS as unknown as TenantItem[])
    : ((tenantsRaw as { results?: TenantItem[] } | undefined)?.results ?? []);

  const totalTenants  = tenantStats?.total   ?? MOCK_PLATFORM_STATS.total_tenants;
  const activeTenants = tenantStats?.active  ?? MOCK_PLATFORM_STATS.active_tenants;
  const trialTenants  = tenantStats?.trial   ?? MOCK_PLATFORM_STATS.trial_tenants;
  const churned = isGuest ? MOCK_PLATFORM_STATS.churned_this_month : (tenantStats?.new_this_month ?? 0);

  const topTenants: TenantItem[]    = isGuest
    ? ([...MOCK_TENANTS].sort((a, b) => (b.members as number) - (a.members as number)).slice(0, 5) as unknown as TenantItem[])
    : allTenants.slice(0, 5);
  const recentTenants: TenantItem[] = isGuest
    ? ([...MOCK_TENANTS].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5) as unknown as TenantItem[])
    : allTenants.slice(0, 5);

  const planDistrib = isGuest
    ? MOCK_PLAN_DISTRIBUTION
    : byPlan.map(p => ({ name: p.plan__name, count: p.count, revenue: 0, color: '#f59e0b' }));

  // Recompute churn display
  const churnDisplay = ((churned / Math.max(totalTenants, 1)) * 100).toFixed(1);

  return (
    <div className="space-y-6 max-w-6xl" dir="rtl">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <BarChart3 size={20} className="text-amber-500" />
            التحليلات والإحصاءات
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">مقاييس المنصة — تحديث شبه فوري</p>
        </div>
        {/* Period filter */}
        <div className="flex items-center gap-1 rounded-xl border border-border bg-muted/30 p-1 text-sm">
          {(['7d', '30d', '90d'] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                'px-3 py-1.5 rounded-lg font-medium transition-colors',
                period === p ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {p === '7d' ? '٧ أيام' : p === '30d' ? '٣٠ يوم' : '٩٠ يوم'}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'MRR الحالي', value: `${MOCK_PLATFORM_STATS.mrr.toLocaleString('ar-SA')} ر.س`,
            icon: DollarSign, color: 'from-amber-400 to-orange-500',
            trend: { value: MOCK_PLATFORM_STATS.mrr_growth, up: true },
            sub: 'مقارنة بالشهر الماضي',
          },
          {
            label: 'ARR المتوقع', value: `${(MOCK_PLATFORM_STATS.arr / 1000).toFixed(0)}k ر.س`,
            icon: TrendingUp, color: 'from-emerald-400 to-teal-500',
            trend: { value: MOCK_PLATFORM_STATS.mrr_growth, up: true },
            sub: `متوسط ${avgMRRPerTenant} ر.س / نادٍ`,
          },
          {
            label: 'الأندية النشطة', value: `${MOCK_PLATFORM_STATS.active_tenants}`,
            icon: Building2, color: 'from-blue-400 to-indigo-500',
            trend: { value: 4.2, up: true },
            sub: `${MOCK_PLATFORM_STATS.trial_tenants} تجريبي`,
          },
          {
            label: 'معدل التوقف', value: `${churnRate}%`,
            icon: Activity, color: 'from-rose-400 to-red-500',
            trend: { value: 0.8, up: false },
            sub: `${MOCK_PLATFORM_STATS.churned_this_month} نادٍ هذا الشهر`,
          },
        ].map((item, i) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="relative overflow-hidden">
              <div className={cn('absolute -top-6 -left-6 w-20 h-20 rounded-full opacity-10 bg-gradient-to-br', item.color)} />
              <div className="flex items-start justify-between mb-3">
                <div className={cn('h-9 w-9 rounded-xl flex items-center justify-center bg-gradient-to-br', item.color)}>
                  <item.icon size={16} className="text-white" />
                </div>
                <span className={cn(
                  'flex items-center gap-0.5 text-xs font-semibold',
                  item.trend.up ? 'text-emerald-500' : 'text-red-500',
                )}>
                  {item.trend.up ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
                  {item.trend.value}%
                </span>
              </div>
              <p className="text-2xl font-black text-foreground">{item.value}</p>
              <p className="text-sm text-muted-foreground mt-0.5">{item.label}</p>
              <p className="text-[11px] text-muted-foreground/60 mt-1">{item.sub}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Platform health bar */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="p-4">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            {[
              { icon: Wifi,          label: 'وقت التشغيل',      value: `${MOCK_PLATFORM_STATS.platform_uptime}%`,   cls: 'text-emerald-500' },
              { icon: Users,         label: 'إجمالي الأندية',    value: totalTenants, cls: 'text-blue-500' },
              { icon: ShieldCheck,   label: 'نشط',  value: activeTenants, cls: 'text-violet-500' },
              { icon: CalendarCheck, label: 'تجريبي', value: trialTenants, cls: 'text-amber-500' },
              { icon: Clock,         label: 'موقوف', value: tenantStats?.suspended ?? 0, cls: 'text-cyan-500' },
            ].map(h => (
              <div key={h.label} className="flex items-center gap-2 text-sm">
                <h.icon size={14} className={h.cls} />
                <span className="text-muted-foreground">{h.label}:</span>
                <span className="font-bold text-foreground">{h.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </motion.div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* MRR Chart */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
          <Card>
            <SectionTitle icon={TrendingUp} label="نمو MRR — آخر ٧ أشهر" color="text-amber-500" />
            <p className="text-xs text-muted-foreground mb-4">
              من {MOCK_MRR_CHART[0].mrr.toLocaleString()} إلى {MOCK_MRR_CHART[MOCK_MRR_CHART.length - 1].mrr.toLocaleString()} ر.س
            </p>
            <div className="flex items-end gap-2 h-36">
              {MOCK_MRR_CHART.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                  <span className="text-[9px] text-muted-foreground group-hover:text-amber-500 transition-colors">
                    {d.mrr >= 1000 ? `${(d.mrr / 1000).toFixed(1)}k` : d.mrr}
                  </span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${(d.mrr / BAR_MAX_MRR) * 100}%` }}
                    transition={{ delay: 0.3 + i * 0.04 }}
                    className={cn(
                      'w-full rounded-t-md cursor-default',
                      i === MOCK_MRR_CHART.length - 1
                        ? 'bg-amber-500 shadow-lg shadow-amber-500/30'
                        : 'bg-amber-200 dark:bg-amber-800/70 hover:bg-amber-400',
                    )}
                  />
                  <span className="text-[9px] text-muted-foreground text-center leading-none">{d.month.slice(0, 3)}</span>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>

        {/* Tenant growth */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card>
            <SectionTitle icon={Building2} label="نمو الأندية المشتركة" color="text-blue-500" />
            <p className="text-xs text-muted-foreground mb-4">
              من {TENANT_GROWTH[0].count} إلى {TENANT_GROWTH[TENANT_GROWTH.length - 1].count} نادٍ
            </p>
            <div className="flex items-end gap-2 h-36">
              {TENANT_GROWTH.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                  <span className="text-[9px] text-muted-foreground group-hover:text-blue-500 transition-colors">{d.count}</span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${(d.count / BAR_MAX_TENANT) * 100}%` }}
                    transition={{ delay: 0.35 + i * 0.04 }}
                    className={cn(
                      'w-full rounded-t-md cursor-default',
                      i === TENANT_GROWTH.length - 1
                        ? 'bg-blue-500 shadow-lg shadow-blue-500/30'
                        : 'bg-blue-200 dark:bg-blue-800/70 hover:bg-blue-400',
                    )}
                  />
                  <span className="text-[9px] text-muted-foreground text-center">{d.month}</span>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Plan distribution + Feature usage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.17 }}>
          <Card className="h-full">
            <SectionTitle icon={DollarSign} label="توزيع الإيراد حسب الباقة" color="text-amber-500" />
            <div className="space-y-4">
              {MOCK_PLAN_DISTRIBUTION.map(p => (
                <div key={p.name}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-semibold" style={{ color: p.color }}>{p.name}</span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold text-foreground">{p.revenue.toLocaleString('ar-SA')} ر.س</span>
                      <span className="text-muted-foreground text-xs">{p.count} نادٍ</span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(p.count / MOCK_PLATFORM_STATS.total_tenants) * 100}%` }}
                      transition={{ delay: 0.4, duration: 0.7 }}
                      className="h-2 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.19 }}>
          <Card className="h-full">
            <SectionTitle icon={BarChart3} label="استخدام المميزات (% من الأندية)" color="text-violet-500" />
            <div className="space-y-3">
              {FEATURE_USAGE.map(f => (
                <div key={f.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-foreground font-medium">{f.label}</span>
                    <span className="text-muted-foreground font-semibold">{f.pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${f.pct}%` }}
                      transition={{ delay: 0.45, duration: 0.6 }}
                      className="h-1.5 rounded-full"
                      style={{ backgroundColor: f.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Top tenants + Recent signups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}>
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <Users size={14} className="text-blue-500" /> أكبر الأندية (بالأعضاء)
              </h3>
            </div>
            <div className="divide-y divide-border">
              {topTenants.map((t, i) => (
                <div key={(t.id as string) ?? i} className="flex items-center gap-4 px-5 py-3 hover:bg-muted/20 transition-colors">
                  <span className={cn('text-sm font-black w-5 text-center', i === 0 ? 'text-amber-500' : 'text-muted-foreground')}>
                    {i === 0 ? '🥇' : `#${i + 1}`}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{t.name as string}</p>
                    <p className="text-xs text-muted-foreground">{(t.plan_name ?? t.plan) as string ?? '—'} · {t.city as string ?? ''}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }}>
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <CalendarCheck size={14} className="text-emerald-500" /> آخر الأندية المنضمة
              </h3>
            </div>
            <div className="divide-y divide-border">
              {recentTenants.map((t, i) => {
                const statusStr = t.status as string ?? 'ACTIVE';
                const badge = STATUS_BADGE[statusStr] ?? { label: statusStr, cls: 'bg-muted text-muted-foreground' };
                const createdDate = t.created_at as string ?? '';
                return (
                  <div key={(t.id as string) ?? i} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/20 transition-colors">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-xs font-black">{(t.name as string).slice(0, 2)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{t.name as string}</p>
                      <p className="text-xs text-muted-foreground">{t.city as string ?? ''} · {createdDate}</p>
                    </div>
                    <span className={cn('text-[11px] font-semibold px-2 py-1 rounded-full flex-shrink-0', badge.cls)}>
                      {badge.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}


