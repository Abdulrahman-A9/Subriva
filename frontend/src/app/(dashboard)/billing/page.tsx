'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TrendingUp, Clock, AlertCircle, Plus, X, Search, Download, FileSpreadsheet, FileText, Printer, ChevronDown } from 'lucide-react';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { MOCK_BILLING_SUMMARY, MOCK_INVOICES, MOCK_MEMBERS, MOCK_GYM_PLANS } from '@/lib/mock-data';
import { toast } from 'sonner';
import type { Invoice, GymMembershipPlan, Member } from '@atlascore/shared';
import DateRangeFilter, { type DateRange, ALL_TIME } from '@/components/ui/date-range-filter';
import { exportCSV, exportExcel, printTableReport } from '@/lib/export';

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  DRAFT:         { label: 'مسودة',     className: 'bg-muted text-muted-foreground' },
  SENT:          { label: 'مُرسلة',    className: 'bg-primary/10 text-primary' },
  PARTIAL:       { label: 'جزئي',      className: 'bg-warning/10 text-warning' },
  PAID:          { label: 'مدفوعة',    className: 'bg-success/10 text-success' },
  OVERDUE:       { label: 'متأخرة',    className: 'bg-destructive/10 text-destructive' },
  CANCELLED:     { label: 'ملغاة',     className: 'bg-muted text-muted-foreground' },
};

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

function SummaryCard({ title, value, icon: Icon, className = '' }: {
  title: string; value: string; icon: React.ElementType; className?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 flex items-center gap-4">
      <div className={cn('flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg', className)}>
        <Icon size={18} />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{title}</p>
        <p className="text-xl font-bold text-foreground mt-0.5">{value}</p>
      </div>
    </div>
  );
}

export default function BillingPage() {
  const { isGuest } = useAuthStore();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({ member_id: '', plan_id: '', amount: '', due_date: '' });
  const [dateRange, setDateRange] = useState<DateRange>(ALL_TIME);
  const [search, setSearch] = useState('');
  const qc = useQueryClient();

  const { data: membersData } = useQuery({
    queryKey: ['members-list-billing'],
    queryFn: (): Promise<{ results: Member[] }> =>
      isGuest
        ? Promise.resolve({ results: MOCK_MEMBERS as Member[] })
        : apiClient.members.list({ page_size: 200 }),
    enabled: showNew,
  });
  const { data: plansData } = useQuery({
    queryKey: ['gym-plans-billing'],
    queryFn: () =>
      isGuest
        ? Promise.resolve(MOCK_GYM_PLANS as unknown as GymMembershipPlan[])
        : apiClient.gym.membershipPlans(),
    enabled: showNew,
  });
  const membersList = membersData?.results ?? [];
  const plansList: GymMembershipPlan[] = plansData ?? [];

  const createInvoiceMutation = useMutation<{ success: boolean }, Error, typeof newForm>({
    mutationFn: (form) =>
      isGuest
        ? Promise.resolve({ success: true })
        : apiClient.billing.createInvoice({
            member: form.member_id,
            total: parseFloat(form.amount),
            due_date: form.due_date || undefined,
          }).then(() => ({ success: true })),
    onSuccess: () => {
      toast.success('تم إنشاء الفاتورة بنجاح');
      setShowNew(false);
      setNewForm({ member_id: '', plan_id: '', amount: '', due_date: '' });
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['billing-summary'] });
    },
    onError: () => toast.error('فشل إنشاء الفاتورة'),
  });

  const { data: summary } = useQuery({
    queryKey: ['billing-summary'],
    queryFn: () =>
      isGuest
        ? Promise.resolve(MOCK_BILLING_SUMMARY)
        : apiClient.billing.summary(),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', page, status],
    queryFn: () => {
      if (isGuest) {
        const filtered = status ? MOCK_INVOICES.filter((i) => i.status === status) : MOCK_INVOICES;
        return Promise.resolve({
          results: filtered,
          pagination: { count: filtered.length, total_pages: 1, current_page: 1, next: null, previous: null },
        });
      }
      return apiClient.billing.invoices({ page, status: status || undefined });
    },
    placeholderData: (prev) => prev,
  });

  const invoices: Invoice[] = data?.results ?? [];
  const total = data?.pagination?.count ?? 0;

  const displayInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (dateRange.from || dateRange.to) {
        const d = new Date(inv.created_at);
        if (dateRange.from && d < dateRange.from) return false;
        if (dateRange.to) { const to = new Date(dateRange.to); to.setHours(23,59,59,999); if (d > to) return false; }
      }
      if (search) {
        const q = search.toLowerCase();
        if (!inv.member_name.toLowerCase().includes(q) && !inv.invoice_number.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [invoices, dateRange, search]);

  const filteredRevenue = displayInvoices.filter(i => i.status === 'PAID').reduce((s, i) => s + i.total, 0);
  const filteredPending = displayInvoices.filter(i => (i.status as string) === 'SENT' || i.status === 'PARTIAL').length;
  const filteredOverdue = displayInvoices.filter(i => i.status === 'OVERDUE').length;

  const handlePDF = () => printTableReport({
    title: 'تقرير الفواتير',
    subtitle: `${displayInvoices.length} فاتورة · إيرادات محصّلة: ${formatCurrency(filteredRevenue)}`,
    dateRange: dateRange.label,
    headers: ['رقم الفاتورة', 'العضو', 'الإجمالي', 'المتبقي', 'تاريخ الاستحقاق', 'الحالة'],
    rows: displayInvoices.map(inv => [
      inv.invoice_number, inv.member_name, `${inv.total} ${inv.currency}`,
      `${inv.balance_due} ${inv.currency}`,
      inv.due_date ? formatDate(inv.due_date) : '—',
      STATUS_MAP[inv.status]?.label ?? inv.status,
    ]),
    summaryRows: [
      { label: 'الإيرادات المحصّلة', value: formatCurrency(filteredRevenue) },
      { label: 'فواتير معلقة', value: String(filteredPending) },
      { label: 'فواتير متأخرة', value: String(filteredOverdue) },
    ],
  });
  const handleExcel = () => exportExcel(
    displayInvoices.map(inv => ({
      'رقم الفاتورة': inv.invoice_number, 'العضو': inv.member_name,
      'الإجمالي': inv.total, 'المتبقي': inv.balance_due,
      'الحالة': STATUS_MAP[inv.status]?.label ?? inv.status,
      'تاريخ الاستحقاق': inv.due_date ? formatDate(inv.due_date) : '',
    })),
    `فواتير-${dateRange.label}`, 'الفواتير'
  );
  const handleCSV = () => exportCSV(
    displayInvoices.map(inv => ({
      'رقم الفاتورة': inv.invoice_number, 'العضو': inv.member_name,
      'الإجمالي': inv.total, 'المتبقي': inv.balance_due,
      'الحالة': STATUS_MAP[inv.status]?.label ?? inv.status,
    })),
    `فواتير-${dateRange.label}`
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">الفواتير</h1>
          <p className="text-sm text-muted-foreground">
            {total} فاتورة إجمالاً
            {dateRange.from && (
              <span className="mr-2 rounded-full bg-primary/10 text-primary px-2 py-0.5 text-xs font-medium">{dateRange.label}</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <DateRangeFilter value={dateRange} onChange={setDateRange} />
          <ExportMenu onPDF={handlePDF} onExcel={handleExcel} onCSV={handleCSV} />
          <button
            onClick={() => setShowNew(true)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus size={15} />
            فاتورة جديدة
          </button>
        </div>
      </div>

      {/* New Invoice Modal */}
      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h3 className="font-semibold text-foreground">فاتورة جديدة</h3>
              <button onClick={() => setShowNew(false)} className="text-muted-foreground hover:text-foreground"><X size={16}/></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">العضو <span className="text-destructive">*</span></label>
                <select value={newForm.member_id} onChange={e => setNewForm(f => ({...f, member_id: e.target.value}))}
                  className="w-full rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30">
                  <option value="">— اختر عضو —</option>
                  {membersList.map((m: Member) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">الخدمة / الخطة</label>
                <select value={newForm.plan_id} onChange={e => setNewForm(f => ({...f, plan_id: e.target.value, amount: plansList.find(p=>String(p.id)===e.target.value)?.price?.toString() ?? f.amount}))}
                  className="w-full rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30">
                  <option value="">— اختر خطة —</option>
                  {plansList.map(p => <option key={p.id} value={String(p.id)}>{p.name} — {formatCurrency(p.price)}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">المبلغ (SAR)</label>
                <input type="number" value={newForm.amount} onChange={e => setNewForm(f => ({...f, amount: e.target.value}))}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">تاريخ الاستحقاق</label>
                <input type="date" value={newForm.due_date} onChange={e => setNewForm(f => ({...f, due_date: e.target.value}))}
                  className="w-full rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
            </div>
            <div className="flex gap-3 justify-end px-6 pb-5">
              <button onClick={() => setShowNew(false)} className="rounded-lg border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">إلغاء</button>
              <button
                onClick={() => {
                  if (!newForm.member_id) { toast.error('اختر عضوًا'); return; }
                  if (!newForm.amount || parseFloat(newForm.amount) <= 0) { toast.error('أدخل مبلغاً صحيحاً'); return; }
                  createInvoiceMutation.mutate(newForm);
                }}
                disabled={createInvoiceMutation.isPending}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {createInvoiceMutation.isPending ? <div className="h-3.5 w-3.5 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" /> : <Plus size={14}/>}
                حفظ الفاتورة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Summary cards — dynamic based on date filter */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard
          title={dateRange.from ? 'الإيرادات المحصّلة في الفترة' : 'إيرادات هذا الشهر'}
          value={formatCurrency(dateRange.from ? filteredRevenue : (summary?.total_revenue_this_month ?? 0))}
          icon={TrendingUp}
          className="bg-success/10 text-success"
        />
        <SummaryCard
          title="فواتير معلقة"
          value={String(dateRange.from ? filteredPending : (summary?.pending_invoices_count ?? 0))}
          icon={Clock}
          className="bg-warning/10 text-warning"
        />
        <SummaryCard
          title="فواتير متأخرة"
          value={String(dateRange.from ? filteredOverdue : (summary?.overdue_count ?? 0))}
          icon={AlertCircle}
          className="bg-destructive/10 text-destructive"
        />
      </div>

      {/* Search */}
      <div className="relative w-full max-w-xs">
        <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث بالاسم أو رقم الفاتورة..."
          className="w-full rounded-lg border border-border bg-background py-2 pr-9 pl-4 text-sm text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:border-transparent outline-none"
        />
      </div>

      {/* Status Filters */}
      <div className="flex gap-2 flex-wrap">
        {['', 'PAID', 'PARTIAL', 'OVERDUE', 'SENT'].map((s) => (
          <button
            key={s}
            onClick={() => { setStatus(s); setPage(1); }}
            className={cn(
              'rounded-full px-4 py-1.5 text-xs font-medium border transition-colors',
              status === s
                ? 'bg-primary text-primary-foreground border-primary'
                : 'border-border text-muted-foreground hover:bg-muted'
            )}
          >
            {s === '' ? 'الكل' : STATUS_MAP[s]?.label ?? s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center p-10">
            <div className="h-7 w-7 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          </div>
        ) : invoices.length === 0 ? (
          <p className="text-center text-muted-foreground text-sm p-10">لا توجد فواتير</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">رقم الفاتورة</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground hidden sm:table-cell">العضو</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">الإجمالي</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">المتبقي</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">تاريخ الاستحقاق</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {displayInvoices.map((inv) => {
                const st = STATUS_MAP[inv.status] ?? { label: inv.status, className: '' };
                return (
                  <tr key={inv.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-foreground">{inv.invoice_number}</td>
                    <td className="py-3 px-4 text-muted-foreground hidden sm:table-cell">{inv.member_name}</td>
                    <td className="py-3 px-4 font-medium text-foreground">{formatCurrency(inv.total)}</td>
                    <td className="py-3 px-4 text-muted-foreground hidden md:table-cell">{formatCurrency(inv.balance_due)}</td>
                    <td className="py-3 px-4 text-muted-foreground">{inv.due_date ? formatDate(inv.due_date) : '—'}</td>
                    <td className="py-3 px-4">
                      <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium', st.className)}>
                        {st.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {total > 20 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>صفحة {page} من {Math.ceil(total / 20)}</span>
          <div className="flex gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >السابق</button>
            <button
              disabled={page >= Math.ceil(total / 20)}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >التالي</button>
          </div>
        </div>
      )}
    </div>
  );
}
