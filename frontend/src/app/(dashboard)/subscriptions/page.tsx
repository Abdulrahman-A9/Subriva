'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, RefreshCw, Snowflake, XCircle, CalendarClock, AlertTriangle, CheckCircle2, ChevronDown, Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { cn, formatCurrency, formatDate, getInitials } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { apiClient } from '@/lib/api';
import { MOCK_MEMBERSHIPS, MOCK_GYM_PLANS } from '@/lib/mock-data';
import type { Membership, GymMembershipPlan } from '@atlascore/shared';
import DateRangeFilter, { type DateRange, ALL_TIME } from '@/components/ui/date-range-filter';
import { exportCSV, exportExcel, printTableReport } from '@/lib/export';

// ── Status config ──────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  ACTIVE:    { label: 'نشطة',    className: 'bg-success/10 text-success',         icon: CheckCircle2 },
  FROZEN:    { label: 'مجمّدة',  className: 'bg-blue-500/10 text-blue-500',       icon: Snowflake },
  EXPIRED:   { label: 'منتهية',  className: 'bg-muted text-muted-foreground',     icon: XCircle },
  CANCELLED: { label: 'ملغاة',   className: 'bg-destructive/10 text-destructive', icon: XCircle },
};

type FilterTab = 'ALL' | 'ACTIVE' | 'EXPIRING' | 'FROZEN' | 'EXPIRED';
const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'ALL',      label: 'الكل' },
  { key: 'ACTIVE',   label: 'نشطة' },
  { key: 'EXPIRING', label: 'تنتهي قريباً' },
  { key: 'FROZEN',   label: 'مجمّدة' },
  { key: 'EXPIRED',  label: 'منتهية' },
];

function ExportMenu({ onPDF, onExcel, onCSV }: { onPDF: () => void; onExcel: () => void; onCSV: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function h(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(v => !v)} className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors">
        <Download size={14} />تصدير<ChevronDown size={12} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 z-20 min-w-[150px] rounded-xl border border-border bg-card shadow-lg overflow-hidden">
          {([{ icon: Printer, label: 'PDF / طباعة', fn: onPDF }, { icon: FileSpreadsheet, label: 'Excel (.xlsx)', fn: onExcel }, { icon: FileText, label: 'CSV', fn: onCSV }] as const).map(({ icon: Icon, label, fn }) => (
            <button key={label} onClick={() => { fn(); setOpen(false); }}
              className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-foreground hover:bg-muted transition-colors">
              <Icon size={14} className="text-muted-foreground" />{label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DaysPill({ days, status }: { days: number; status: string }) {
  if (status === 'EXPIRED')   return <span className="text-xs text-muted-foreground">—</span>;
  if (status === 'FROZEN')    return <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-500"><Snowflake size={10}/>مجمّد</span>;
  if (status === 'CANCELLED') return <span className="text-xs text-muted-foreground">ملغي</span>;
  if (days <= 0)  return <span className="inline-flex rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-medium text-destructive">منتهية</span>;
  if (days <= 7)  return <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-warning"><AlertTriangle size={10}/>{days} أيام</span>;
  if (days <= 30) return <span className="inline-flex rounded-full bg-warning/10 px-2.5 py-0.5 text-xs font-medium text-warning">{days} يوم</span>;
  return <span className="text-xs font-medium text-muted-foreground">{days} يوم</span>;
}

export default function SubscriptionsPage() {
  const { isGuest } = useAuthStore();
  const qc = useQueryClient();
  const [search, setSearch]       = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [showPlans, setShowPlans] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>(ALL_TIME);
  const [dateMode, setDateMode]   = useState<'start' | 'end'>('start');

  const { data, isLoading } = useQuery({
    queryKey: ['memberships-all'],
    queryFn: () =>
      isGuest
        ? Promise.resolve({ results: MOCK_MEMBERSHIPS, pagination: { count: MOCK_MEMBERSHIPS.length, total_pages: 1, current_page: 1, next: null, previous: null } })
        : apiClient.members.allMemberships(),
    staleTime: 30_000,
  });

  const { data: plansData } = useQuery({
    queryKey: ['gym-plans'],
    queryFn: () => isGuest ? Promise.resolve(MOCK_GYM_PLANS as unknown as GymMembershipPlan[]) : apiClient.gym.membershipPlans(),
    staleTime: 120_000,
  });
  const gymPlans: GymMembershipPlan[] = plansData ?? [];

  const all: Membership[] = data?.results ?? [];

  const filtered = useMemo(() => {
    return all.filter((ms) => {
      const matchSearch = !search || ms.member_name.includes(search) || ms.plan_name.includes(search);
      if (!matchSearch) return false;
      if (activeTab === 'ACTIVE')   { if (!(ms.status === 'ACTIVE' && ms.days_remaining > 7)) return false; }
      else if (activeTab === 'EXPIRING') { if (!(ms.status === 'ACTIVE' && ms.days_remaining <= 7)) return false; }
      else if (activeTab === 'FROZEN')   { if (ms.status !== 'FROZEN') return false; }
      else if (activeTab === 'EXPIRED')  { if (ms.status !== 'EXPIRED' && ms.status !== 'CANCELLED') return false; }
      // date range filter
      if (dateRange.from || dateRange.to) {
        const dateStr = dateMode === 'start' ? ms.start_date : ms.end_date;
        const d = new Date(dateStr);
        if (dateRange.from && d < dateRange.from) return false;
        if (dateRange.to) { const to = new Date(dateRange.to); to.setHours(23,59,59,999); if (d > to) return false; }
      }
      return true;
    });
  }, [all, search, activeTab, dateRange, dateMode]);

  const activeCount   = all.filter((m) => m.status === 'ACTIVE' && m.days_remaining > 7).length;
  const expiringCount = all.filter((m) => m.status === 'ACTIVE' && m.days_remaining <= 7).length;
  const frozenCount   = all.filter((m) => m.status === 'FROZEN').length;
  const expiredCount  = all.filter((m) => m.status === 'EXPIRED' || m.status === 'CANCELLED').length;
  const totalRevenue  = all.reduce((s, m) => s + m.price_paid, 0);
  const filteredRevenue = filtered.reduce((s, m) => s + m.price_paid, 0);

  const handlePDF = () => printTableReport({
    title: 'تقرير الاشتراكات',
    subtitle: `${filtered.length} اشتراك · إجمالي: ${formatCurrency(filteredRevenue)}`,
    dateRange: `${dateRange.label}${dateRange.from ? ` (حسب ${dateMode === 'start' ? 'تاريخ البدء' : 'تاريخ الانتهاء'})` : ''}`,
    headers: ['العضو', 'الباقة', 'تاريخ البدء', 'تاريخ الانتهاء', 'المبلغ', 'الحالة'],
    rows: filtered.map(ms => [
      ms.member_name, ms.plan_name, formatDate(ms.start_date),
      formatDate(ms.end_date), `${ms.price_paid} SAR`,
      STATUS_CONFIG[ms.status]?.label ?? ms.status,
    ]),
    summaryRows: [
      { label: 'إجمالي الإيرادات', value: formatCurrency(filteredRevenue) },
      { label: 'عدد الاشتراكات', value: String(filtered.length) },
    ],
  });
  const handleExcel = () => exportExcel(
    filtered.map(ms => ({
      'العضو': ms.member_name, 'الباقة': ms.plan_name,
      'تاريخ البدء': ms.start_date, 'تاريخ الانتهاء': ms.end_date,
      'المبلغ': ms.price_paid, 'الحالة': STATUS_CONFIG[ms.status]?.label ?? ms.status,
    })),
    `اشتراكات-${dateRange.label}`, 'الاشتراكات'
  );
  const handleCSV = () => exportCSV(
    filtered.map(ms => ({
      'العضو': ms.member_name, 'الباقة': ms.plan_name,
      'تاريخ البدء': ms.start_date, 'تاريخ الانتهاء': ms.end_date,
      'المبلغ': ms.price_paid,
    })),
    `اشتراكات-${dateRange.label}`
  );

  const renewMutation = useMutation({
    mutationFn: (ms: Membership) => isGuest ? Promise.resolve(ms) : Promise.reject(new Error('Not implemented')),
    onSuccess: (ms) => { toast.success(`تم تجديد اشتراك ${ms.member_name} بنجاح`); },
  });
  const freezeMutation = useMutation({
    mutationFn: (ms: Membership) => isGuest ? Promise.resolve(ms) : Promise.reject(new Error('Not implemented')),
    onSuccess: (ms) => { toast.success(`تم تجميد اشتراك ${ms.member_name}`); },
  });
  const cancelMutation = useMutation({
    mutationFn: (ms: Membership) => isGuest ? Promise.resolve(ms) : Promise.reject(new Error('Not implemented')),
    onSuccess: (ms) => { toast.error(`تم إلغاء اشتراك ${ms.member_name}`); },
  });

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">الاشتراكات</h1>
          <p className="text-sm text-muted-foreground">
            {all.length} اشتراك إجمالاً
            {dateRange.from && (
              <span className="mr-2 rounded-full bg-primary/10 text-primary px-2 py-0.5 text-xs font-medium">{dateRange.label}</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <ExportMenu onPDF={handlePDF} onExcel={handleExcel} onCSV={handleCSV} />
          <button
            onClick={() => toast.info('في وضع العرض التجريبي')}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all"
          >
            <Plus size={16} />
            اشتراك جديد
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'نشطة',        value: activeCount,   color: 'text-success',          bg: 'bg-success/10',   icon: CheckCircle2  },
          { label: 'تنتهي قريباً',value: expiringCount, color: 'text-warning',          bg: 'bg-warning/10',   icon: AlertTriangle },
          { label: 'مجمّدة',      value: frozenCount,   color: 'text-blue-500',         bg: 'bg-blue-500/10',  icon: Snowflake     },
          { label: 'منتهية',      value: expiredCount,  color: 'text-muted-foreground', bg: 'bg-muted',        icon: XCircle       },
        ].map(({ label, value, color, bg, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
            <div className={cn('flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg', bg)}>
              <Icon size={18} className={color} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className={cn('text-2xl font-bold', color)}>{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter tabs + Date filter + Search */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Date Range Filter + mode toggle */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex rounded-lg border border-border bg-muted/30 text-xs overflow-hidden">
            <button onClick={() => setDateMode('start')}
              className={cn('px-3 py-1.5 font-medium transition-colors',
                dateMode === 'start' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
              تاريخ البدء
            </button>
            <button onClick={() => setDateMode('end')}
              className={cn('px-3 py-1.5 font-medium transition-colors',
                dateMode === 'end' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
              تاريخ الانتهاء
            </button>
          </div>
          <DateRangeFilter value={dateRange} onChange={setDateRange} />
        </div>

        <div className="flex gap-1 p-1 rounded-lg border border-border bg-muted/30 flex-wrap">
          {FILTER_TABS.map(({ key, label }) => {
            const count =
              key === 'ALL' ? all.length :
              key === 'ACTIVE' ? activeCount :
              key === 'EXPIRING' ? expiringCount :
              key === 'FROZEN' ? frozenCount : expiredCount;
            return (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-all flex items-center gap-1.5',
                  activeTab === key
                    ? 'bg-background shadow-sm text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {label}
                <span className={cn(
                  'rounded-full px-1.5 py-0.5 text-xs font-bold min-w-[18px] text-center',
                  activeTab === key ? 'bg-primary/10 text-primary' : 'bg-muted-foreground/20 text-muted-foreground'
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم العضو أو الباقة..."
            className="w-full rounded-lg border border-border bg-background py-2 pr-9 pl-4 text-sm text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:border-transparent outline-none"
          />
        </div>
      </div>

      {/* Memberships table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center p-10">
            <div className="h-7 w-7 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-muted-foreground text-sm p-10">لا توجد اشتراكات مطابقة</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground min-w-[160px]">العضو</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">الباقة</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground hidden sm:table-cell">تاريخ البدء</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">تاريخ الانتهاء</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">المتبقي</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">المبلغ</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">الحالة</th>
                  <th className="py-3 px-4 text-muted-foreground font-medium text-right">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((ms) => {
                  const statusInfo = STATUS_CONFIG[ms.status] ?? STATUS_CONFIG.ACTIVE;
                  const isExpiring = ms.status === 'ACTIVE' && ms.days_remaining <= 7;
                  return (
                    <tr
                      key={ms.id}
                      className={cn(
                        'hover:bg-muted/20 transition-colors',
                        isExpiring && 'bg-warning/5 hover:bg-warning/10'
                      )}
                    >
                      {/* Member */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                            {getInitials(ms.member_name)}
                          </div>
                          <Link
                            href={`/members/${ms.member}`}
                            className="font-medium text-foreground hover:text-primary hover:underline transition-colors truncate"
                          >
                            {ms.member_name}
                          </Link>
                        </div>
                      </td>
                      {/* Plan */}
                      <td className="py-3 px-4">
                        <span className="rounded-full bg-primary/5 border border-primary/20 px-2.5 py-0.5 text-xs font-medium text-primary">
                          {ms.plan_name}
                        </span>
                      </td>
                      {/* Start */}
                      <td className="py-3 px-4 text-muted-foreground hidden sm:table-cell">
                        {formatDate(ms.start_date)}
                      </td>
                      {/* End */}
                      <td className="py-3 px-4 text-muted-foreground">
                        {formatDate(ms.end_date)}
                      </td>
                      {/* Days remaining */}
                      <td className="py-3 px-4">
                        <DaysPill days={ms.days_remaining} status={ms.status} />
                      </td>
                      {/* Price */}
                      <td className="py-3 px-4 font-medium text-foreground">
                        {formatCurrency(ms.price_paid)}
                      </td>
                      {/* Status */}
                      <td className="py-3 px-4">
                        <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', statusInfo.className)}>
                          <statusInfo.icon size={10} />
                          {statusInfo.label}
                        </span>
                      </td>
                      {/* Actions */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1 justify-end">
                          <button
                            onClick={() => renewMutation.mutate(ms)}
                            disabled={renewMutation.isPending}
                            className="flex items-center gap-1 rounded-md bg-success/10 px-2.5 py-1 text-xs font-medium text-success hover:bg-success/20 transition-colors disabled:opacity-50"
                          >
                            <RefreshCw size={11} />
                            تجديد
                          </button>
                          {ms.status === 'ACTIVE' && (
                            <button
                              onClick={() => freezeMutation.mutate(ms)}
                              disabled={freezeMutation.isPending}
                              className="flex items-center gap-1 rounded-md bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-500 hover:bg-blue-500/20 transition-colors disabled:opacity-50"
                            >
                              <Snowflake size={11} />
                              تجميد
                            </button>
                          )}
                          {(ms.status === 'ACTIVE' || ms.status === 'FROZEN') && (
                            <button
                              onClick={() => cancelMutation.mutate(ms)}
                              disabled={cancelMutation.isPending}
                              title="إلغاء"
                              className="rounded-md p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            >
                              <XCircle size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Revenue total */}
      <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
        <span>إجمالي إيرادات الاشتراكات{dateRange.from ? ' (المصفّاة)' : ''}:</span>
        <span className="font-bold text-foreground text-base">{formatCurrency(dateRange.from ? filteredRevenue : totalRevenue)}</span>
      </div>

      {/* Gym Plans Section */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <button
          onClick={() => setShowPlans((v) => !v)}
          className="w-full flex items-center justify-between p-5 text-right hover:bg-muted/30 transition-colors"
        >
          <div className="flex items-center gap-3">
            <CalendarClock size={18} className="text-primary" />
            <div>
              <p className="font-semibold text-foreground">باقات الاشتراك المتاحة في النادي</p>
              <p className="text-xs text-muted-foreground mt-0.5">{gymPlans.length} باقات — انقر للعرض والإدارة</p>
            </div>
          </div>
          <ChevronDown size={16} className={cn('text-muted-foreground transition-transform', showPlans && 'rotate-180')} />
        </button>

        {showPlans && (
          <div className="border-t border-border">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">اسم الباقة</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">الفئة</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">المدة</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">السعر</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">أيام تجميد</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">الحالة</th>
                    <th className="py-3 px-4" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {gymPlans.map((plan) => (
                    <tr key={plan.id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-3 px-4 font-medium text-foreground">{plan.name}</td>
                      <td className="py-3 px-4">
                        <span className={cn(
                          'rounded-full px-2.5 py-0.5 text-xs font-medium',
                          plan.category === 'VIP'     ? 'bg-yellow-500/10 text-yellow-600' :
                          plan.category === 'PREMIUM' ? 'bg-primary/10 text-primary' :
                          plan.category === 'TRIAL'   ? 'bg-muted text-muted-foreground' :
                                                         'bg-muted text-muted-foreground'
                        )}>
                          {plan.category === 'VIP' ? 'VIP' : plan.category === 'PREMIUM' ? 'مميزة' : plan.category === 'TRIAL' ? 'تجريبية' : 'عادية'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">{plan.duration_display}</td>
                      <td className="py-3 px-4 font-semibold text-foreground">{formatCurrency(plan.price)}</td>
                      <td className="py-3 px-4 text-muted-foreground">{plan.freeze_allowed_days} يوم</td>
                      <td className="py-3 px-4">
                        <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', plan.is_active ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground')}>
                          {plan.is_active ? 'نشطة' : 'معطّلة'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-left">
                        <button
                          onClick={() => toast.info('تعديل الباقة — غير متاح في وضع العرض التجريبي')}
                          className="text-xs text-primary hover:underline"
                        >
                          تعديل
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-border">
              <button
                onClick={() => toast.info('إضافة باقة — غير متاح في وضع العرض التجريبي')}
                className="flex items-center gap-2 rounded-lg border border-dashed border-border px-4 py-2.5 text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors"
              >
                <Plus size={14} />
                إضافة باقة جديدة
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
