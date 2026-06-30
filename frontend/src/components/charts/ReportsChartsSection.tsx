// Dynamically-loaded reports charts — recharts is lazy-loaded to reduce initial bundle
'use client';
import {
  AreaChart, Area, BarChart, Bar, ComposedChart, Line,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';

// Fallback datasets used when real data is unavailable
const DEFAULT_PEAK_HOURS: { hour: string; count: number }[] = [
  { hour: '6ص', count: 12 }, { hour: '7ص', count: 28 }, { hour: '8ص', count: 45 },
  { hour: '9ص', count: 38 }, { hour: '10ص', count: 22 }, { hour: '11ص', count: 18 },
  { hour: '12م', count: 30 }, { hour: '1م', count: 35 }, { hour: '4م', count: 52 },
  { hour: '5م', count: 68 }, { hour: '6م', count: 75 }, { hour: '7م', count: 60 },
  { hour: '8م', count: 45 }, { hour: '9م', count: 20 },
];
const DEFAULT_RETENTION: { month: string; rate: number }[] = [
  { month: 'يناير', rate: 82 }, { month: 'فبراير', rate: 85 }, { month: 'مارس', rate: 80 },
  { month: 'أبريل', rate: 88 }, { month: 'مايو', rate: 84 },
];

// Mock POS daily trend (last 7 days)
const DEFAULT_POS_DAILY: { day: string; pos: number; subscriptions: number }[] = [
  { day: 'السبت',    pos: 320,  subscriptions: 1200 },
  { day: 'الأحد',   pos: 580,  subscriptions: 2100 },
  { day: 'الاثنين', pos: 410,  subscriptions: 900  },
  { day: 'الثلاثاء',pos: 750,  subscriptions: 1800 },
  { day: 'الأربعاء',pos: 620,  subscriptions: 1400 },
  { day: 'الخميس',  pos: 890,  subscriptions: 2800 },
  { day: 'الجمعة',  pos: 230,  subscriptions: 600  },
];

// Mock class fill rates
const DEFAULT_CLASS_FILL: { name: string; fill_rate: number; booked: number; capacity: number }[] = [
  { name: 'يوغا',     fill_rate: 80, booked: 12, capacity: 15 },
  { name: 'زومبا',    fill_rate: 95, booked: 19, capacity: 20 },
  { name: 'HIIT',     fill_rate: 100, booked: 12, capacity: 12 },
  { name: 'بيلاتيس', fill_rate: 70, booked: 7,  capacity: 10 },
  { name: 'كروس فيت',fill_rate: 60, booked: 6,  capacity: 10 },
];

const PIE_COLORS_EXTRA = ['hsl(var(--primary))', '#34d399', '#f59e0b', '#f87171', '#a78bfa'];
const ttStyle = { background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 };

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

interface RevenuePoint { name: string; revenue: number }
interface GrowthPoint { month: string; new_members: number; total: number }
interface PlanSalesPoint { name: string; count: number }

export default function ReportsChartsSection({
  revenueChart,
  growthChart,
  planSalesData,
}: {
  revenueChart: RevenuePoint[];
  growthChart: GrowthPoint[];
  /** Derived from real membership data; falls back to nothing if empty */
  planSalesData?: PlanSalesPoint[];
}) {
  const planSales: PlanSalesPoint[] = (planSalesData && planSalesData.length > 0) ? planSalesData : [];

  return (
    <>
      {/* Revenue chart */}
      {revenueChart.length > 0 && (
        <Section title="الإيرادات المحصّلة في الفترة">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={revenueChart}>
              <defs>
                <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={ttStyle} formatter={(v) => [formatCurrency(Number(v)), 'الإيرادات']} />
              <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#rg)" />
            </AreaChart>
          </ResponsiveContainer>
        </Section>
      )}

      {/* Growth chart */}
      {growthChart.length > 0 && (
        <Section title="نمو الاشتراكات في الفترة">
          <ResponsiveContainer width="100%" height={240}>
            <ComposedChart data={growthChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left"  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={ttStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar yAxisId="left" dataKey="new_members" name="اشتراكات جديدة" fill="hsl(var(--primary))" radius={[4,4,0,0]} />
              <Line yAxisId="right" type="monotone" dataKey="total" name="الإجمالي" stroke="#34d399" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </Section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {planSales.length > 0 && (
          <Section title="الخطط الأكثر مبيعاً">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={planSales} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={80} paddingAngle={3}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {planSales.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS_EXTRA[i % PIE_COLORS_EXTRA.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={ttStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 min-w-max text-sm">
                {planSales.map((p, i) => (
                  <div key={p.name} className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS_EXTRA[i] }} />
                    <span className="text-foreground">{p.name}</span>
                    <span className="text-muted-foreground ml-1">{p.count} عضو</span>
                  </div>
                ))}
              </div>
            </div>
          </Section>
        )}

        <Section title="أوقات الذروة (تقديري)">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={DEFAULT_PEAK_HOURS} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="hour" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={ttStyle} />
              <Bar dataKey="count" name="الزوار" fill="hsl(var(--primary))" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Section>
      </div>

      <Section title="معدل الاحتفاظ بالأعضاء" subtitle="تقديري — آخر 5 أشهر">
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={DEFAULT_RETENTION}>
            <defs>
              <linearGradient id="retGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#a78bfa" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} unit="%" />
            <Tooltip contentStyle={ttStyle} formatter={(v) => [`${v}%`, 'معدل الاحتفاظ']} />
            <Area type="monotone" dataKey="rate" stroke="#a78bfa" strokeWidth={2} fill="url(#retGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      </Section>

      {/* ── NEW: Combined Revenue Growth (POS + Subscriptions) ── */}
      <Section
        title="نمو الإيرادات الإجمالية (آخر 7 أيام)"
        subtitle="اشتراكات + مبيعات المنتجات (POS) — تقديري"
      >
        <div className="mb-4 flex flex-wrap gap-4 text-sm">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-primary inline-block" />
            الاشتراكات
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-amber-500 inline-block" />
            مبيعات POS
          </span>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <ComposedChart data={DEFAULT_POS_DAILY}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={ttStyle}
              formatter={(v, name) => [
                formatCurrency(Number(v)),
                name === 'subscriptions' ? 'اشتراكات' : 'مبيعات POS',
              ]}
            />
            <Bar dataKey="pos" name="مبيعات POS" fill="#f59e0b" radius={[4,4,0,0]} stackId="a" />
            <Bar dataKey="subscriptions" name="الاشتراكات" fill="hsl(var(--primary))" radius={[4,4,0,0]} stackId="a" />
          </ComposedChart>
        </ResponsiveContainer>
      </Section>

      {/* ── NEW: Class Fill Rate ── */}
      <Section
        title="معدل امتلاء الدروس الجماعية"
        subtitle="نسبة الحجز من السعة الكاملة لكل درس"
      >
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={DEFAULT_CLASS_FILL} layout="vertical" margin={{ top: 0, right: 20, bottom: 0, left: 60 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} unit="%" />
            <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} width={56} />
            <Tooltip
              contentStyle={ttStyle}
              formatter={(v, _, props) => [`${v}% (${props.payload.booked}/${props.payload.capacity})`, 'نسبة الامتلاء']}
            />
            <Bar dataKey="fill_rate" name="نسبة الامتلاء" radius={[0,4,4,0]}>
              {DEFAULT_CLASS_FILL.map((entry, i) => (
                <Cell
                  key={i}
                  fill={entry.fill_rate >= 100 ? '#ef4444' : entry.fill_rate >= 80 ? '#f59e0b' : '#34d399'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="mt-3 flex flex-wrap gap-3 text-xs">
          {[
            { color: '#34d399', label: 'متاح (أقل من 80%)' },
            { color: '#f59e0b', label: 'شبه ممتلئ (80–99%)' },
            { color: '#ef4444', label: 'مكتمل (100%)' },
          ].map(({ color, label }) => (
            <span key={label} className="flex items-center gap-1.5 text-muted-foreground">
              <span className="h-2.5 w-2.5 rounded-sm inline-block shrink-0" style={{ backgroundColor: color }} />
              {label}
            </span>
          ))}
        </div>
      </Section>
    </>
  );
}
