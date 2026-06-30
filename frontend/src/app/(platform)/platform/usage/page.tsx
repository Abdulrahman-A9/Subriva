'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity, Users, Globe, Clock, TrendingUp, Zap, Server,
  Eye, MousePointer, BarChart3, Wifi, ArrowUpRight, ArrowDownRight,
  ShieldCheck, AlertCircle, CheckCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { MOCK_TENANTS, MOCK_PLATFORM_STATS, MOCK_MRR_CHART } from '@/lib/mock-data';

// ── Mock real-time usage data ──────────────────────────────────────────────────

const ACTIVE_USERS_NOW = 47;
const PAGE_VIEWS_TODAY = 1243;
const API_CALLS_TODAY = 28540;
const AVG_RESPONSE_MS = 138;

const FEATURE_USAGE = [
  { name: 'إدارة الأعضاء',      uses: 4820, pct: 95, color: 'bg-violet-500' },
  { name: 'تسجيل الحضور',       uses: 3990, pct: 78, color: 'bg-cyan-500' },
  { name: 'الفواتير',            uses: 2310, pct: 45, color: 'bg-emerald-500' },
  { name: 'جلسات التدريب',      uses: 1870, pct: 37, color: 'bg-orange-500' },
  { name: 'التقارير',            uses: 1540, pct: 30, color: 'bg-pink-500' },
  { name: 'الإعلانات',           uses:  890, pct: 17, color: 'bg-yellow-500' },
  { name: 'إعدادات النادي',      uses:  560, pct: 11, color: 'bg-indigo-500' },
  { name: 'بوابة الأعضاء',       uses:  420, pct:  8, color: 'bg-purple-500' },
];

const HOURLY_TRAFFIC = [12, 8, 5, 4, 6, 14, 32, 65, 88, 92, 79, 83, 95, 87, 76, 81, 90, 84, 71, 58, 43, 31, 22, 15];

const DEVICE_DIST = [
  { label: 'سطح المكتب', pct: 54, color: 'bg-violet-500' },
  { label: 'الجوال',     pct: 39, color: 'bg-cyan-500' },
  { label: 'تابلت',      pct:  7, color: 'bg-amber-500' },
];

const SYSTEM_HEALTH = [
  { label: 'API Server',   status: 'ok',   latency: '92ms',  uptime: '99.97%' },
  { label: 'Database',     status: 'ok',   latency: '14ms',  uptime: '99.99%' },
  { label: 'Auth Service', status: 'ok',   latency: '38ms',  uptime: '100%' },
  { label: 'File Storage', status: 'warn', latency: '245ms', uptime: '99.81%' },
  { label: 'Email Queue',  status: 'ok',   latency: '—',     uptime: '99.94%' },
];

const TOP_PAGES = [
  { path: '/dashboard',   views: 8420, bounce: '23%' },
  { path: '/members',     views: 5340, bounce: '31%' },
  { path: '/attendance',  views: 4890, bounce: '18%' },
  { path: '/billing',     views: 3210, bounce: '27%' },
  { path: '/',            views: 2980, bounce: '58%' },
  { path: '/sessions',    views: 1870, bounce: '22%' },
];

// ── Components ─────────────────────────────────────────────────────────────────

function KpiCard({ label, value, sub, icon: Icon, color, trend }: { label: string; value: string | number; sub?: string; icon: React.ElementType; color: string; trend?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start justify-between">
        <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center', color)}>
          <Icon size={18} className="text-white" />
        </div>
        {trend !== undefined && (
          <span className={cn('flex items-center gap-0.5 text-xs font-semibold', trend >= 0 ? 'text-emerald-600' : 'text-red-500')}>
            {trend >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="mt-3 text-2xl font-bold text-foreground">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
      {sub && <p className="text-xs text-muted-foreground/70 mt-0.5">{sub}</p>}
    </motion.div>
  );
}

const BAR_MAX = Math.max(...HOURLY_TRAFFIC);

export default function UsagePage() {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day');

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Activity size={20} className="text-amber-500" />
            مراقبة الاستخدام
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">بيانات حية للزيارات، المميزات، والنظام</p>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl border border-border bg-card p-1">
          {(['day', 'week', 'month'] as const).map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className={cn('px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                period === p ? 'bg-amber-500 text-white' : 'text-muted-foreground hover:text-foreground')}>
              {p === 'day' ? 'اليوم' : p === 'week' ? 'الأسبوع' : 'الشهر'}
            </button>
          ))}
        </div>
      </div>

      {/* Live indicator */}
      <div className="flex items-center gap-2 w-fit rounded-full border border-emerald-500/30 bg-emerald-500/5 px-4 py-2">
        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="text-sm text-emerald-600 font-medium">{ACTIVE_USERS_NOW} مستخدم نشط الآن</span>
        <span className="text-xs text-muted-foreground">— تحديث كل 30 ثانية</span>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="زيارات اليوم"        value={PAGE_VIEWS_TODAY.toLocaleString('ar-SA')} icon={Eye}         color="bg-violet-500"  trend={12} />
        <KpiCard label="استدعاءات API"       value={API_CALLS_TODAY.toLocaleString('ar-SA')}  icon={Zap}         color="bg-cyan-500"    trend={8} />
        <KpiCard label="متوسط وقت الاستجابة" value={`${AVG_RESPONSE_MS}ms`}                  icon={Clock}       color="bg-amber-500"   trend={-3} />
        <KpiCard label="جلسات المستخدمين"    value="312"                                       icon={Users}       color="bg-emerald-500" trend={5} sub="منفردة اليوم" />
      </div>

      {/* Hourly traffic + device split */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Hourly chart */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="lg:col-span-2 rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <Globe size={15} className="text-amber-500" /> حركة الزيارات/ساعة
            </h3>
            <span className="text-xs text-muted-foreground">آخر 24 ساعة</span>
          </div>
          <div className="flex items-end gap-1 h-28">
            {HOURLY_TRAFFIC.map((v, i) => (
              <motion.div key={i} className="flex-1 flex flex-col items-center gap-1"
                initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: i * 0.018 }} style={{ transformOrigin: 'bottom' }}>
                <div
                  className={cn('w-full rounded-sm transition-colors', i === 13 ? 'bg-amber-500' : 'bg-amber-500/30')}
                  style={{ height: `${(v / BAR_MAX) * 100}%` }}
                  title={`${i}:00 — ${v} زيارة`}
                />
              </motion.div>
            ))}
          </div>
          <div className="flex justify-between mt-2 text-[10px] text-muted-foreground/50">
            <span>12 ا.ص</span><span>6 ص</span><span>12 م</span><span>6 م</span><span>12 ا.م</span>
          </div>
        </motion.div>

        {/* Device split */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-2xl border border-border bg-card p-5">
          <h3 className="font-semibold text-foreground flex items-center gap-2 mb-4">
            <MousePointer size={15} className="text-amber-500" /> توزيع الأجهزة
          </h3>
          <div className="space-y-4">
            {DEVICE_DIST.map((d, i) => (
              <div key={i}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-foreground/80">{d.label}</span>
                  <span className="font-bold text-foreground">{d.pct}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-border overflow-hidden">
                  <motion.div className={cn('h-full rounded-full', d.color)}
                    initial={{ width: 0 }} animate={{ width: `${d.pct}%` }}
                    transition={{ duration: 1, delay: 0.3 + i * 0.1 }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 pt-4 border-t border-border">
            <p className="text-xs text-muted-foreground mb-1">إجمالي الجلسات</p>
            <p className="text-2xl font-black text-foreground">312</p>
          </div>
        </motion.div>
      </div>

      {/* Feature usage + Top pages */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Feature usage */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="rounded-2xl border border-border bg-card p-5">
          <h3 className="font-semibold text-foreground flex items-center gap-2 mb-4">
            <BarChart3 size={15} className="text-amber-500" /> أكثر المميزات استخداماً
          </h3>
          <div className="space-y-3">
            {FEATURE_USAGE.map((f, i) => (
              <div key={i}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-foreground/80">{f.name}</span>
                  <span className="text-xs text-muted-foreground">{f.uses.toLocaleString('ar-SA')} استخدام</span>
                </div>
                <div className="h-2 rounded-full bg-border overflow-hidden">
                  <motion.div className={cn('h-full rounded-full', f.color)}
                    initial={{ width: 0 }} animate={{ width: `${f.pct}%` }}
                    transition={{ duration: 0.9, delay: 0.3 + i * 0.07 }} />
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Top pages */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="rounded-2xl border border-border bg-card p-5">
          <h3 className="font-semibold text-foreground flex items-center gap-2 mb-4">
            <Eye size={15} className="text-amber-500" /> أكثر الصفحات زيارة
          </h3>
          <div className="space-y-2">
            {TOP_PAGES.map((p, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground/50 w-4">{i + 1}</span>
                  <code className="text-sm text-foreground font-mono">{p.path}</code>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span>{p.views.toLocaleString('ar-SA')} مشاهدة</span>
                  <span className="text-amber-600">{p.bounce} ارتداد</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* System Health */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        className="rounded-2xl border border-border bg-card p-5">
        <h3 className="font-semibold text-foreground flex items-center gap-2 mb-4">
          <Server size={15} className="text-amber-500" /> حالة النظام
        </h3>
        <div className="space-y-2">
          {SYSTEM_HEALTH.map((s, i) => (
            <div key={i} className="flex items-center gap-4 py-2.5 px-3 rounded-xl border border-border/50 hover:bg-muted/20 transition-colors">
              {s.status === 'ok'
                ? <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                : <AlertCircle size={16} className="text-amber-500 shrink-0" />}
              <span className="flex-1 text-sm font-medium text-foreground">{s.label}</span>
              <span className="text-xs text-muted-foreground">{s.latency}</span>
              <span className={cn('text-xs font-semibold', s.status === 'ok' ? 'text-emerald-600' : 'text-amber-600')}>{s.uptime}</span>
              <div className={cn('h-2 w-2 rounded-full', s.status === 'ok' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500 animate-pulse')} />
            </div>
          ))}
        </div>
      </motion.div>

      {/* Tenant activity */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
        className="rounded-2xl border border-border bg-card p-5">
        <h3 className="font-semibold text-foreground flex items-center gap-2 mb-4">
          <Wifi size={15} className="text-amber-500" /> نشاط الأندية الأخير
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted-foreground text-xs border-b border-border">
                <th className="text-right pb-2 font-medium">النادي</th>
                <th className="text-right pb-2 font-medium">الباقة</th>
                <th className="text-right pb-2 font-medium">الأعضاء</th>
                <th className="text-right pb-2 font-medium">حضور اليوم</th>
                <th className="text-right pb-2 font-medium">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {MOCK_TENANTS.slice(0, 8).map((t, i) => (
                <tr key={i} className="hover:bg-muted/20 transition-colors">
                  <td className="py-2.5 font-medium text-foreground">{t.name}</td>
                  <td className="py-2.5 text-muted-foreground">{t.plan}</td>
                  <td className="py-2.5 text-muted-foreground">{t.members}</td>
                  <td className="py-2.5 text-muted-foreground">{Math.floor(t.members * 0.3 + Math.random() * 10)}</td>
                  <td className="py-2.5">
                    <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium',
                      t.status === 'ACTIVE' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                      : t.status === 'TRIAL' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700'
                      : 'bg-red-100 dark:bg-red-900/30 text-red-600')}>
                      {t.status === 'ACTIVE' ? 'نشط' : t.status === 'TRIAL' ? 'تجريبي' : 'موقوف'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
