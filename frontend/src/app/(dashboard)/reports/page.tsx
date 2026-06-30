'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';

const ReportsChartsSection = dynamic(
  () => import('@/components/charts/ReportsChartsSection'),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-6 animate-pulse">
        {[240, 240, 200, 200].map((h, i) => (
          <div key={i} className="rounded-xl border border-border bg-muted/30" style={{ height: h }} />
        ))}
      </div>
    ),
  }
);
import {
  TrendingUp, Users, CalendarCheck, BarChart2, Percent,
  Download, FileSpreadsheet, FileText, Printer, ChevronDown,
} from 'lucide-react';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import DateRangeFilter, { type DateRange, ALL_TIME } from '@/components/ui/date-range-filter';
import { exportCSV, exportExcel, printTableReport } from '@/lib/export';
import { usePlanStore } from '@/stores/plan.store';
import { useAuthStore } from '@/stores/auth.store';
import { apiClient } from '@/lib/api';
import Link from 'next/link';
import type { Invoice, Membership, Member } from '@atlascore/shared';
import {
  MOCK_INVOICES,
  MOCK_MEMBERSHIPS,
  MOCK_MEMBERS,
} from '@/lib/mock-data';

const ARABIC_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];


function inRange(dateStr: string | null | undefined, range: DateRange) {
  if (!range.from || !range.to) return true;
  if (!dateStr) return false;
  const d = new Date(dateStr);
  return d >= range.from && d <= range.to;
}
function monthKey(dateStr: string) {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function monthLabel(key: string) {
  const [y, m] = key.split('-');
  return `${ARABIC_MONTHS[Number(m) - 1]} ${y}`;
}
function buildRevenueChart(invoices: Invoice[]) {
  const byMonth: Record<string, number> = {};
  invoices.filter((i) => i.status === 'PAID').forEach((inv) => {
    const k = monthKey(inv.paid_at || inv.created_at);
    byMonth[k] = (byMonth[k] ?? 0) + inv.total;
  });
  return Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, revenue]) => ({ name: monthLabel(k), revenue }));
}
function buildGrowthChart(memberships: Membership[]) {
  const byMonth: Record<string, number> = {};
  memberships.forEach((ms) => {
    const k = monthKey(ms.start_date);
    byMonth[k] = (byMonth[k] ?? 0) + 1;
  });
  let total = 0;
  return Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, count]) => { total += count; return { month: monthLabel(k), new_members: count, total }; });
}

function ExportMenu({ onPDF, onExcel, onCSV }: { onPDF(): void; onExcel(): void; onCSV(): void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
      >
        <Download size={14} className="text-primary" />
        تصدير
        <ChevronDown size={12} className={cn('text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute left-0 z-50 mt-1 w-44 rounded-xl border border-border bg-card shadow-xl overflow-hidden">
          {[
            { Icon: Printer, label: 'طباعة / PDF', action: onPDF },
            { Icon: FileSpreadsheet, label: 'Excel (.xlsx)', action: onExcel },
            { Icon: FileText, label: 'CSV', action: onCSV },
          ].map(({ Icon, label, action }) => (
            <button key={label} onClick={() => { action(); setOpen(false); }}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors text-right">
              <Icon size={14} className="text-muted-foreground shrink-0" />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function KpiCard({ icon: Icon, title, value, sub, color, delta }: {
  icon: React.ElementType; title: string; value: string; sub: string; color: string; delta?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 flex items-center gap-4">
      <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg', color)}>
        <Icon size={20} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-muted-foreground">{title}</p>
        <p className="text-2xl font-bold text-foreground mt-0.5 truncate">{value}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
      </div>
      {delta && (
        <span className={cn('text-xs font-semibold rounded-full px-2 py-0.5 shrink-0',
          delta.startsWith('+') ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive')}>
          {delta}
        </span>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h2 className="text-base font-semibold text-foreground mb-5">{title}</h2>
      {children}
    </div>
  );
}

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState<DateRange>(ALL_TIME);
  const hasFeature = usePlanStore(s => s.hasFeature);
  const { isGuest } = useAuthStore();

  const { data: invoicesData } = useQuery({
    queryKey: ['reports-invoices'],
    queryFn: (): Promise<{ results: Invoice[] }> =>
      isGuest
        ? Promise.resolve({ results: MOCK_INVOICES as Invoice[] })
        : apiClient.billing.invoices({ page_size: 200 }),
  });
  const { data: membershipsData } = useQuery({
    queryKey: ['reports-memberships'],
    queryFn: (): Promise<{ results: Membership[] }> =>
      isGuest
        ? Promise.resolve({ results: MOCK_MEMBERSHIPS as Membership[] })
        : apiClient.members.allMemberships({ page_size: 200 }),
  });
  const { data: membersData } = useQuery({
    queryKey: ['reports-members'],
    queryFn: (): Promise<{ results: Member[] }> =>
      isGuest
        ? Promise.resolve({ results: MOCK_MEMBERS as Member[] })
        : apiClient.members.list({ page_size: 200 }),
  });

  const allInvoices: Invoice[]     = invoicesData?.results ?? [];
  const allMemberships: Membership[] = membershipsData?.results ?? [];
  const allMembers                  = membersData?.results ?? [];

  const filteredInvoices = useMemo(
    () => allInvoices.filter((i) => inRange(i.created_at, dateRange)), [allInvoices, dateRange]);
  const filteredMemberships = useMemo(
    () => allMemberships.filter((m) => inRange(m.start_date, dateRange)), [allMemberships, dateRange]);
  const filteredMembers = useMemo(
    () => allMembers.filter((m: Member) => inRange(m.created_at, dateRange)), [allMembers, dateRange]);

  const paidInvoices = filteredInvoices.filter(i => i.status === 'PAID');
  const totalRevenue = paidInvoices.reduce((s, i) => s + i.total, 0);
  const paidCount = paidInvoices.length;
  const overdueCount = filteredInvoices.filter(i => i.status === 'OVERDUE').length;
  const activeSubsCount = filteredMemberships.filter(m => m.status === 'ACTIVE').length;
  const totalCount = filteredMemberships.length;
  const avgRetention = totalCount > 0 ? Math.round(activeSubsCount / totalCount * 100) : 0;
  const totalSubRevenue = filteredMemberships.reduce((s, m) => s + m.price_paid, 0);

  const revenueChart = useMemo(() => buildRevenueChart(filteredInvoices), [filteredInvoices]);
  const growthChart = useMemo(() => buildGrowthChart(filteredMemberships), [filteredMemberships]);

  // Derive real plan sales distribution from membership data
  const planSalesData = useMemo(() => {
    const counts: Record<string, number> = {};
    allMemberships.forEach((m) => {
      const name = (m as unknown as Record<string, unknown>).plan_name as string ?? 'أخرى';
      counts[name] = (counts[name] ?? 0) + 1;
    });
    return Object.entries(counts)
      .sort(([, a], [, b]) => b - a)
      .map(([name, count]) => ({ name, count }));
  }, [allMemberships]);

  const handlePDF = () => printTableReport({
    title: 'تقرير الفواتير والإيرادات',
    subtitle: `إجمالي: ${formatCurrency(totalRevenue)} · ${filteredInvoices.length} فاتورة`,
    dateRange: dateRange.label,
    headers: ['رقم الفاتورة', 'العضو', 'الإجمالي', 'المدفوع', 'الحالة', 'التاريخ'],
    rows: filteredInvoices.map(inv => [
      inv.invoice_number, inv.member_name,
      `${inv.total} ${inv.currency}`, `${inv.amount_paid} ${inv.currency}`,
      inv.status === 'PAID' ? 'مدفوعة' : inv.status === 'OVERDUE' ? 'متأخرة' : inv.status,
      formatDate(inv.created_at),
    ]),
    summaryRows: [
      { label: 'إجمالي الإيرادات المحصّلة', value: formatCurrency(totalRevenue) },
      { label: 'عدد الفواتير', value: String(filteredInvoices.length) },
    ],
  });

  const handleExcel = () => exportExcel(
    filteredInvoices.map(inv => ({
      'رقم الفاتورة': inv.invoice_number, 'العضو': inv.member_name,
      'الإجمالي': inv.total, 'المدفوع': inv.amount_paid, 'الحالة': inv.status,
      'التاريخ': formatDate(inv.created_at),
    })),
    `تقرير-الفواتير-${dateRange.label}`, 'الفواتير'
  );

  const handleCSV = () => exportCSV(
    filteredInvoices.map(inv => ({
      'رقم الفاتورة': inv.invoice_number, 'العضو': inv.member_name,
      'الإجمالي': inv.total, 'المدفوع': inv.amount_paid, 'الحالة': inv.status,
      'التاريخ': formatDate(inv.created_at),
    })),
    `تقرير-الفواتير-${dateRange.label}`
  );

  const isEmpty = filteredInvoices.length === 0 && filteredMemberships.length === 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">التقارير والتحليلات</h1>
          <p className="text-sm text-muted-foreground mt-1">
            نظرة شاملة على أداء النادي
            {dateRange.from && (
              <span className="mr-2 rounded-full bg-primary/10 text-primary px-2 py-0.5 text-xs font-medium">
                {dateRange.label}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <DateRangeFilter value={dateRange} onChange={setDateRange} />
          {hasFeature('reports_export') ? (
            <ExportMenu onPDF={handlePDF} onExcel={handleExcel} onCSV={handleCSV} />
          ) : (
            <Link
              href="/settings/subscription"
              className="flex items-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
            >
              <Download size={13} />
              تصدير — باقة احترافي+
            </Link>
          )}
        </div>
      </div>

      {/* Empty state */}
      {isEmpty && (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <BarChart2 size={36} className="mx-auto mb-3 text-muted-foreground/40" />
          <p className="text-muted-foreground">لا توجد بيانات في الفترة المحددة</p>
          <button onClick={() => setDateRange(ALL_TIME)} className="mt-3 text-sm text-primary hover:underline">
            عرض كل الفترات
          </button>
        </div>
      )}

      {!isEmpty && (
        <>
          {/* KPI row 1 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard icon={TrendingUp}    title="الإيرادات المحصّلة"  value={formatCurrency(totalRevenue)}           sub={`${paidCount} فاتورة مدفوعة`}      color="bg-success/10 text-success" />
            <KpiCard icon={Users}         title="أعضاء جدد"           value={String(filteredMembers.length)}         sub="انضموا في الفترة"                   color="bg-primary/10 text-primary" />
            <KpiCard icon={CalendarCheck} title="اشتراكات جديدة"      value={String(filteredMemberships.length)}     sub={`${activeSubsCount} نشطة`}          color="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" />
            <KpiCard icon={Percent}       title="معدل الاحتفاظ"       value={`${avgRetention}%`}                     sub="متوسط آخر 5 أشهر"                   color="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400" />
          </div>

          {/* KPI row 2 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'إيرادات الاشتراكات', value: formatCurrency(totalSubRevenue), color: 'text-primary' },
              { label: 'فواتير متأخرة',       value: String(overdueCount),            color: 'text-destructive' },
              { label: 'إجمالي الفواتير',     value: String(filteredInvoices.length), color: 'text-foreground' },
              { label: 'متوسط الفاتورة',      value: paidCount ? formatCurrency(Math.round(totalRevenue / paidCount)) : '—', color: 'text-foreground' },
            ].map(k => (
              <div key={k.label} className="rounded-xl border border-border bg-card p-4 text-center">
                <p className="text-xs text-muted-foreground">{k.label}</p>
                <p className={cn('text-lg font-bold mt-1', k.color)}>{k.value}</p>
              </div>
            ))}
          </div>

          {/* Recharts charts — lazy loaded via next/dynamic */}
          <ReportsChartsSection
            revenueChart={revenueChart}
            growthChart={growthChart}
            planSalesData={planSalesData}
          />

          {/* Filtered invoices table */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">تفاصيل الفواتير المصفّاة</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{filteredInvoices.length} فاتورة</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    {['رقم الفاتورة', 'العضو', 'الإجمالي', 'المدفوع', 'الحالة', 'التاريخ'].map(h => (
                      <th key={h} className="text-right py-2.5 px-4 font-medium text-muted-foreground text-xs">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-2.5 px-4 font-mono text-xs text-foreground">{inv.invoice_number}</td>
                      <td className="py-2.5 px-4 text-foreground">{inv.member_name}</td>
                      <td className="py-2.5 px-4 font-mono text-foreground">{formatCurrency(inv.total)}</td>
                      <td className="py-2.5 px-4 font-mono text-success">{formatCurrency(inv.amount_paid)}</td>
                      <td className="py-2.5 px-4">
                        <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium',
                          inv.status === 'PAID'    ? 'bg-success/10 text-success' :
                          inv.status === 'OVERDUE' ? 'bg-destructive/10 text-destructive' :
                          inv.status === 'PARTIAL' ? 'bg-warning/10 text-warning' : 'bg-muted text-muted-foreground')}>
                          {inv.status === 'PAID' ? 'مدفوعة' : inv.status === 'OVERDUE' ? 'متأخرة' : inv.status === 'PARTIAL' ? 'جزئي' : inv.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-muted-foreground text-xs">{formatDate(inv.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-border bg-muted/40">
                    <td colSpan={2} className="py-2.5 px-4 text-xs font-semibold text-muted-foreground">الإجمالي</td>
                    <td className="py-2.5 px-4 font-bold text-foreground font-mono">{formatCurrency(filteredInvoices.reduce((s, i) => s + i.total, 0))}</td>
                    <td className="py-2.5 px-4 font-bold text-success font-mono">{formatCurrency(totalRevenue)}</td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
