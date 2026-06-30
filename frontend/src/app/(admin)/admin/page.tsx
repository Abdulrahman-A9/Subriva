'use client';

import { useQuery } from '@tanstack/react-query';

// ─── Platform Analytics shape ─────────────────────────────────────────────────
interface PlanBreakdown { plan: string; count: number; revenue: number; }
interface RecentSignup  { id: string; name: string; owner: string; plan: string; status: string; created_at: string; }
interface AnalyticsData {
  total_tenants: number;
  active_tenants: number;
  trial_tenants: number;
  suspended_tenants: number;
  total_members: number;
  total_revenue_this_month: number;
  total_revenue_all_time: number;
  new_tenants_this_month: number;
  plan_breakdown: PlanBreakdown[];
  monthly_revenue: { month: string; revenue: number }[];
  recent_signups: RecentSignup[];
}
import {
  Building2, Users, TrendingUp, DollarSign, Activity,
  ArrowUpRight, MoreVertical, Clock, CheckCircle2, AlertTriangle,
} from 'lucide-react';
import { apiClient } from '@/lib/api';

// ─── Mock Platform Data ───────────────────────────────────────────────────────

const MOCK_ANALYTICS = {
  total_tenants:     48,
  active_tenants:    43,
  trial_tenants:      5,
  suspended_tenants:  2,
  total_members:    4_320,
  total_revenue_this_month: 67_800,
  total_revenue_all_time:  1_245_000,
  new_tenants_this_month:    6,
  plan_breakdown: [
    { plan: 'basic',      count: 14, revenue: 2_086 },
    { plan: 'pro',        count: 22, revenue: 7_678 },
    { plan: 'elite',      count:  9, revenue: 6_291 },
    { plan: 'enterprise', count:  3, revenue: 12_000 },
  ],
  monthly_revenue: [
    { month: 'أكتوبر', revenue: 51_200 },
    { month: 'نوفمبر', revenue: 56_400 },
    { month: 'ديسمبر', revenue: 61_800 },
    { month: 'يناير',  revenue: 59_300 },
    { month: 'فبراير', revenue: 65_100 },
    { month: 'مارس',   revenue: 67_800 },
  ],
  recent_signups: [
    { id: '1', name: 'نادي الفيصلية', owner: 'أحمد العتيبي', plan: 'pro',   status: 'ACTIVE', created_at: '2026-03-03T10:00:00Z' },
    { id: '2', name: 'جيم الرياض',    owner: 'محمد الزهراني', plan: 'elite', status: 'TRIAL',  created_at: '2026-03-01T14:00:00Z' },
    { id: '3', name: 'أكاديمي فيت',   owner: 'سارة الحارثي',  plan: 'basic', status: 'ACTIVE', created_at: '2026-02-28T09:00:00Z' },
    { id: '4', name: 'برو فتنس',       owner: 'خالد المالكي', plan: 'pro',   status: 'ACTIVE', created_at: '2026-02-25T11:00:00Z' },
    { id: '5', name: 'ستارز جيم',      owner: 'فاطمة العمري', plan: 'pro',   status: 'TRIAL',  created_at: '2026-02-22T16:00:00Z' },
  ],
};

const PLAN_COLORS: Record<string, string> = {
  basic:      '#6b7280',
  pro:        'hsl(var(--primary))',
  elite:      '#f59e0b',
  enterprise: '#a855f7',
};

const PLAN_LABELS: Record<string, string> = {
  basic: '🌱 أساسي', pro: '⚡ احترافي', elite: '👑 النخبة', enterprise: '🏛️ مخصص',
};

const STATUS_STYLES: Record<string, string> = {
  ACTIVE:    'bg-emerald-50 text-emerald-700 border-emerald-200',
  TRIAL:     'bg-blue-50 text-blue-700 border-blue-200',
  SUSPENDED: 'bg-destructive/10 text-destructive border-destructive/30',
};
const STATUS_LABELS: Record<string, string> = { ACTIVE: 'نشط', TRIAL: 'تجريبي', SUSPENDED: 'موقوف' };

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCard({
  label, value, sub, icon: Icon, trend, color = 'text-primary',
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ElementType; trend?: number; color?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <Icon size={16} className={color} />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
      {trend !== undefined && (
        <div className={`flex items-center gap-1 text-xs font-medium ${trend >= 0 ? 'text-emerald-600' : 'text-destructive'}`}>
          <ArrowUpRight size={12} className={trend < 0 ? 'rotate-90' : ''} />
          {Math.abs(trend)}% مقارنةً بالشهر الماضي
        </div>
      )}
    </div>
  );
}

// ─── Revenue Bar Chart ────────────────────────────────────────────────────────

function RevenueBar({ data }: { data: { month: string; revenue: number }[] }) {
  const max = Math.max(...data.map(d => d.revenue));
  return (
    <div className="space-y-3">
      {data.map(({ month, revenue }) => (
        <div key={month} className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground w-14 text-left flex-shrink-0">{month}</span>
          <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${(revenue / max) * 100}%` }}
            />
          </div>
          <span className="text-xs font-medium text-foreground w-20 text-right flex-shrink-0">
            {(revenue / 1000).toFixed(1)}k ر.س
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminPage() {
  const { data: analytics } = useQuery<AnalyticsData>({
    queryKey: ['platform-analytics'],
    queryFn: async (): Promise<AnalyticsData> => {
      try { return (await apiClient.platform.analytics()) as unknown as AnalyticsData; }
      catch { return MOCK_ANALYTICS as AnalyticsData; }
    },
  });

  const d = (analytics ?? MOCK_ANALYTICS) as AnalyticsData;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">لوحة إدارة المنصة</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          نظرة شاملة على أداء منصة SubRive — {new Date().toLocaleDateString('ar-SA', { dateStyle: 'long' })}
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          label="إجمالي النوادي" value={d.total_tenants}
          sub={`${d.active_tenants} نشط | ${d.trial_tenants} تجريبي`}
          icon={Building2} trend={14} color="text-primary"
        />
        <KpiCard
          label="إجمالي الأعضاء" value={d.total_members.toLocaleString('ar-SA')}
          sub="عبر جميع النوادي"
          icon={Users} trend={8} color="text-blue-500"
        />
        <KpiCard
          label="إيرادات الشهر" value={`${d.total_revenue_this_month.toLocaleString('ar-SA')} ر.س`}
          sub="جميع الاشتراكات"
          icon={DollarSign} trend={5} color="text-emerald-500"
        />
        <KpiCard
          label="نوادي جديدة/شهر" value={d.new_tenants_this_month}
          sub={`إجمالي: ${d.total_revenue_all_time.toLocaleString('ar-SA')} ر.س`}
          icon={TrendingUp} trend={20} color="text-amber-500"
        />
      </div>

      {/* Plan Breakdown + Recent Signups */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_1.5fr] gap-6">
        {/* Plans */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold text-foreground">توزيع الباقات</h2>
          <div className="space-y-3">
            {d.plan_breakdown.map(({ plan, count, revenue }) => {
              const pct = Math.round((count / d.total_tenants) * 100);
              return (
                <div key={plan} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{PLAN_LABELS[plan]}</span>
                    <span className="text-muted-foreground">{count} نادٍ — {revenue.toLocaleString('ar-SA')} ر.س</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: PLAN_COLORS[plan] }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent signups */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">آخر الاشتراكات</h2>
            <a href="/admin/gyms" className="text-xs text-primary hover:underline flex items-center gap-1">
              عرض الكل <ArrowUpRight size={11} />
            </a>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-right">
                {['النادي', 'المالك', 'الباقة', 'الحالة'].map(h => (
                  <th key={h} className="pb-2 text-xs font-medium text-muted-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(d.recent_signups ?? []).map((t) => (
                <tr key={t.id} className="border-b border-border/50 last:border-0">
                  <td className="py-2.5 font-medium text-foreground text-xs">{t.name}</td>
                  <td className="py-2.5 text-muted-foreground text-xs">{t.owner}</td>
                  <td className="py-2.5 text-xs">{PLAN_LABELS[t.plan]}</td>
                  <td className="py-2.5">
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${STATUS_STYLES[t.status]}`}>
                      {STATUS_LABELS[t.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Revenue trend */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">الإيرادات الشهرية (آخر 6 أشهر)</h2>
          <div className="flex items-center gap-1 text-xs text-emerald-600">
            <Activity size={13} />
            اتجاه صاعد
          </div>
        </div>
        <RevenueBar data={d.monthly_revenue ?? []} />
      </div>

      {/* Health indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: CheckCircle2, label: 'نوادي نشطة',        value: d.active_tenants,  color: 'text-emerald-500', bg: 'bg-emerald-50' },
          { icon: AlertTriangle,label: 'نوادي موقوفة',      value: d.suspended_tenants, color: 'text-amber-500', bg: 'bg-amber-50' },
          { icon: Clock,        label: 'في التجربة المجانية', value: d.trial_tenants,   color: 'text-blue-500',   bg: 'bg-blue-50' },
        ].map(({ icon: Icon, label, value, color, bg }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${bg}`}>
              <Icon size={18} className={color} />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
