'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity, TrendingDown, TrendingUp, Ruler, Heart,
  Dumbbell, Target, BarChart2, Calendar, Award,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';
import { apiClient } from '@/lib/api';
import FeatureGate from '@/components/ui/feature-gate';
import type { FitnessMeasurement } from '@atlascore/shared';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_MEASUREMENTS: FitnessMeasurement[] = [
  { id: '1', member: 'm1', member_name: 'أحمد', date: '2025-10-01', weight_kg: 92, height_cm: 178, body_fat_pct: 24, muscle_mass_kg: 52, bmi: 29, waist_cm: 96, hips_cm: 102, created_at: '2025-10-01T10:00:00Z' },
  { id: '2', member: 'm1', member_name: 'أحمد', date: '2025-11-01', weight_kg: 89, height_cm: 178, body_fat_pct: 23, muscle_mass_kg: 53, bmi: 28.1, waist_cm: 94, hips_cm: 101, created_at: '2025-11-01T10:00:00Z' },
  { id: '3', member: 'm1', member_name: 'أحمد', date: '2025-12-01', weight_kg: 86, height_cm: 178, body_fat_pct: 21, muscle_mass_kg: 54, bmi: 27.1, waist_cm: 91, hips_cm: 100, created_at: '2025-12-01T10:00:00Z' },
  { id: '4', member: 'm1', member_name: 'أحمد', date: '2026-01-01', weight_kg: 84, height_cm: 178, body_fat_pct: 19.5, muscle_mass_kg: 55.5, bmi: 26.5, waist_cm: 89, hips_cm: 99, created_at: '2026-01-01T10:00:00Z' },
  { id: '5', member: 'm1', member_name: 'أحمد', date: '2026-02-01', weight_kg: 82, height_cm: 178, body_fat_pct: 18, muscle_mass_kg: 57, bmi: 25.9, waist_cm: 87, hips_cm: 98, created_at: '2026-02-01T10:00:00Z' },
  { id: '6', member: 'm1', member_name: 'أحمد', date: '2026-03-01', weight_kg: 80, height_cm: 178, body_fat_pct: 16.5, muscle_mass_kg: 58.5, bmi: 25.2, waist_cm: 85, hips_cm: 97, created_at: '2026-03-01T10:00:00Z' },
];

// ─── BMI Classification ───────────────────────────────────────────────────────

function getBmiLabel(bmi: number): { label: string; color: string; bg: string } {
  if (bmi < 18.5) return { label: 'نقص الوزن',  color: 'text-blue-500',    bg: 'bg-blue-50' };
  if (bmi < 25)   return { label: 'وزن مثالي',   color: 'text-emerald-600', bg: 'bg-emerald-50' };
  if (bmi < 30)   return { label: 'زيادة وزن',   color: 'text-amber-500',   bg: 'bg-amber-50' };
  return             { label: 'سمنة',            color: 'text-destructive',  bg: 'bg-destructive/10' };
}

// ─── Body Fat Classification ──────────────────────────────────────────────────

function getBfLabel(bf: number): { label: string; color: string } {
  if (bf < 6)  return { label: 'ضروري',        color: 'text-blue-500' };
  if (bf < 14) return { label: 'رياضي',         color: 'text-emerald-600' };
  if (bf < 18) return { label: 'ممتاز (رجال)',  color: 'text-emerald-500' };
  if (bf < 25) return { label: 'معدل طبيعي',    color: 'text-amber-500' };
  return           { label: 'فوق المعدل',       color: 'text-destructive' };
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  label, current, first, unit, icon: Icon, flip = false,
}: {
  label: string; current: number | null; first: number | null;
  unit: string; icon: React.ElementType; flip?: boolean;
}) {
  if (current === null || current === undefined) return null;

  const diff = (first !== null && first !== undefined) ? current - first : null;
  const improved = diff !== null ? (flip ? diff > 0 : diff < 0) : null;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{label}</span>
        <Icon size={14} className="text-muted-foreground" />
      </div>
      <p className="text-2xl font-bold text-foreground">
        {current}
        <span className="text-sm font-normal text-muted-foreground mr-1">{unit}</span>
      </p>
      {diff !== null && (
        <div className={`flex items-center gap-1 text-xs font-medium ${improved ? 'text-emerald-600' : 'text-destructive'}`}>
          {improved ? <TrendingDown size={11} /> : <TrendingUp size={11} />}
          {diff > 0 ? '+' : ''}{diff.toFixed(1)} {unit} منذ البداية
        </div>
      )}
    </div>
  );
}

// ─── Mini Chart ───────────────────────────────────────────────────────────────

function MiniLineChart({
  data, dataKey, color, label,
}: {
  data: { date: string; [k: string]: number | string | null }[];
  dataKey: string;
  color: string;
  label: string;
}) {
  const filtered = data.filter(d => d[dataKey] !== null && d[dataKey] !== undefined);
  if (filtered.length < 2) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-2">
      <p className="text-sm font-medium text-foreground">{label}</p>
      <ResponsiveContainer width="100%" height={120}>
        <LineChart data={filtered} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="date"
            tickFormatter={d => new Date(d).toLocaleDateString('ar-SA', { month: 'short' })}
            tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
          />
          <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
          <Tooltip
            contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
            labelFormatter={d => new Date(d).toLocaleDateString('ar-SA', { dateStyle: 'medium' })}
          />
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={2.5}
            dot={{ r: 3, fill: color }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center gap-4">
      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
        <Activity size={28} className="text-primary" />
      </div>
      <div>
        <p className="font-semibold text-foreground text-lg">لا توجد قياسات بعد</p>
        <p className="text-sm text-muted-foreground mt-1 max-w-xs">
          اطلب من مدرّبك أو الموظف تسجيل قياساتك الأولى لتبدأ رحلتك نحو الهدف
        </p>
      </div>
      <div className="flex items-center gap-2 rounded-xl bg-primary/5 border border-primary/20 px-4 py-3 text-sm text-primary">
        <Target size={14} />
        تواصل مع فريق النادي لبدء التتبع
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FitnessPortalPage() {
  const [activeMetric, setActiveMetric] = useState<'weight' | 'bmi' | 'fat' | 'muscle'>('weight');

  const { data, isLoading } = useQuery({
    queryKey: ['my-fitness'],
    queryFn: async () => {
      try {
        const res = await apiClient.fitness.myMeasurements();
        return res.results;
      } catch {
        return MOCK_MEASUREMENTS;
      }
    },
    staleTime: 5 * 60_000,
  });

  const measurements = useMemo(() => [...(data ?? [])].sort((a, b) => a.date.localeCompare(b.date)), [data]);

  const latest = measurements[measurements.length - 1];
  const first  = measurements[0];

  const chartData = measurements.map(m => ({
    date:        m.date,
    weight:      m.weight_kg      ?? null,
    bmi:         m.bmi            ?? null,
    fat:         m.body_fat_pct   ?? null,
    muscle:      m.muscle_mass_kg ?? null,
    waist:       m.waist_cm       ?? null,
  }));

  const bmiInfo = latest?.bmi ? getBmiLabel(latest.bmi) : null;
  const bfInfo  = latest?.body_fat_pct ? getBfLabel(latest.body_fat_pct) : null;

  const METRICS = [
    { key: 'weight' as const, label: 'الوزن',       color: 'hsl(var(--primary))' },
    { key: 'bmi'    as const, label: 'مؤشر كتلة الجسم', color: '#f59e0b' },
    { key: 'fat'    as const, label: 'الدهون',       color: '#ef4444' },
    { key: 'muscle' as const, label: 'العضلات',      color: '#22c55e' },
  ];

  return (
    <FeatureGate feature="member_portal">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Activity size={20} className="text-primary" />
              قياسات اللياقة البدنية
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {measurements.length} قياس مسجّل — آخر تحديث{' '}
              {latest ? new Date(latest.date).toLocaleDateString('ar-SA', { dateStyle: 'long' }) : '—'}
            </p>
          </div>
          {measurements.length > 0 && (
            <div className="flex items-center gap-1.5 rounded-xl bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
              <Award size={13} />
              {measurements.length} جلسة
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : measurements.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            {/* BMI & Body Fat badges */}
            {(bmiInfo || bfInfo) && (
              <div className="flex flex-wrap gap-2">
                {bmiInfo && (
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${bmiInfo.bg} ${bmiInfo.color}`}>
                    <BarChart2 size={11} />
                    BMI {latest?.bmi?.toFixed(1)} — {bmiInfo.label}
                  </span>
                )}
                {bfInfo && (
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-muted ${bfInfo.color}`}>
                    <Target size={11} />
                    الدهون {latest?.body_fat_pct?.toFixed(1)}% — {bfInfo.label}
                  </span>
                )}
              </div>
            )}

            {/* Key Stats */}
            <div className="grid grid-cols-2 gap-3">
              <StatCard label="الوزن الحالي"       current={latest?.weight_kg ?? null}      first={first?.weight_kg ?? null}     unit="كغ"   icon={Dumbbell} />
              <StatCard label="كتلة العضل"          current={latest?.muscle_mass_kg ?? null}  first={first?.muscle_mass_kg ?? null} unit="كغ"   icon={Activity} flip />
              <StatCard label="نسبة الدهون"         current={latest?.body_fat_pct ?? null}    first={first?.body_fat_pct ?? null}   unit="%"    icon={Target} />
              <StatCard label="محيط الخصر"          current={latest?.waist_cm ?? null}        first={first?.waist_cm ?? null}       unit="سم"   icon={Ruler} />
            </div>

            {/* Main Chart with metric selector */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-sm font-semibold text-foreground">التطور عبر الوقت</p>
                <div className="flex gap-1">
                  {METRICS.map(({ key, label, color }) => (
                    <button
                      key={key}
                      onClick={() => setActiveMetric(key)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${activeMetric === key ? 'text-white' : 'bg-muted text-muted-foreground hover:text-foreground'}`}
                      style={activeMetric === key ? { backgroundColor: color } : {}}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={d => new Date(d).toLocaleDateString('ar-SA', { month: 'short' })}
                    tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip
                    contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                    labelFormatter={d => new Date(d).toLocaleDateString('ar-SA', { dateStyle: 'medium' })}
                  />
                  <Line
                    type="monotone"
                    dataKey={activeMetric}
                    stroke={METRICS.find(m => m.key === activeMetric)?.color ?? 'hsl(var(--primary))'}
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Waist chart */}
            <MiniLineChart data={chartData} dataKey="waist" color="#8b5cf6" label="محيط الخصر (سم)" />

            {/* History Table */}
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="flex items-center gap-2 p-4 border-b border-border">
                <Calendar size={14} className="text-muted-foreground" />
                <p className="text-sm font-semibold text-foreground">سجل القياسات</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/30 border-b border-border">
                    <tr>
                      {['التاريخ', 'الوزن', 'BMI', 'الدهون%', 'العضلات', 'الخصر'].map(h => (
                        <th key={h} className="text-right px-3 py-2 font-medium text-muted-foreground">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...measurements].reverse().map((m) => (
                      <tr key={m.id} className="border-b border-border/50 last:border-0 hover:bg-muted/10">
                        <td className="px-3 py-2.5 font-medium text-foreground">
                          {new Date(m.date).toLocaleDateString('ar-SA', { dateStyle: 'medium' })}
                        </td>
                        <td className="px-3 py-2.5">{m.weight_kg ?? '—'} كغ</td>
                        <td className="px-3 py-2.5">{m.bmi?.toFixed(1) ?? '—'}</td>
                        <td className="px-3 py-2.5">{m.body_fat_pct?.toFixed(1) ?? '—'}%</td>
                        <td className="px-3 py-2.5">{m.muscle_mass_kg ?? '—'} كغ</td>
                        <td className="px-3 py-2.5">{m.waist_cm ?? '—'} سم</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </FeatureGate>
  );
}
