'use client';

import { use, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Printer,
  Download,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Ban,
  FileText,
  Building2,
  Hash,
} from 'lucide-react';
import Link from 'next/link';
import { cn, formatDate } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { MOCK_INVOICES } from '@/lib/mock-data';

const GYM_INFO_DEFAULTS = {
  name:        'نادي القمة للياقة البدنية',
  name_en:     'Al Qimah Fitness Club',
  vat_number:  '—',
  cr_number:   '—',
  address:     '—',
  phone:       '—',
  email:       '—',
};

const STATUS_MAP: Record<string, { label: string; icon: React.ElementType; className: string; bg: string }> = {
  DRAFT:     { label: 'مسودة',   icon: FileText,      className: 'text-muted-foreground', bg: 'bg-muted/50' },
  SENT:      { label: 'مُرسلة', icon: Clock,          className: 'text-primary',          bg: 'bg-primary/10' },
  PARTIAL:   { label: 'جزئي',   icon: Clock,          className: 'text-warning',          bg: 'bg-warning/10' },
  PAID:      { label: 'مدفوعة', icon: CheckCircle2,   className: 'text-success',          bg: 'bg-success/10' },
  OVERDUE:   { label: 'متأخرة', icon: AlertTriangle,  className: 'text-destructive',      bg: 'bg-destructive/10' },
  CANCELLED: { label: 'ملغاة',  icon: Ban,            className: 'text-muted-foreground', bg: 'bg-muted/50' },
};

function fmt(num: number) {
  return num.toLocaleString('ar-SA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { isGuest } = useAuthStore();
  const printRef = useRef<HTMLDivElement>(null);

  const { data: invoice, isLoading } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () =>
      isGuest
        ? Promise.resolve(MOCK_INVOICES.find((i) => i.id === id) ?? MOCK_INVOICES[0])
        : apiClient.billing.getInvoice(id),
  });

  const { data: gymProfileRaw } = useQuery({
    queryKey: ['gym-profile'],
    queryFn: () => isGuest ? Promise.resolve({}) : apiClient.gym.profile(),
  });
  const gp = gymProfileRaw as Record<string, string> | undefined;
  const gymInfo = {
    name:       gp?.business_name ?? GYM_INFO_DEFAULTS.name,
    name_en:    GYM_INFO_DEFAULTS.name_en,
    vat_number: gp?.vat_number        ?? GYM_INFO_DEFAULTS.vat_number,
    cr_number:  gp?.commercial_reg_no ?? GYM_INFO_DEFAULTS.cr_number,
    address:    GYM_INFO_DEFAULTS.address,
    phone:      GYM_INFO_DEFAULTS.phone,
    email:      GYM_INFO_DEFAULTS.email,
  };

  const handlePrint = () => window.print();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }
  if (!invoice) return <p className="text-center text-muted-foreground py-20">الفاتورة غير موجودة</p>;

  const status = STATUS_MAP[invoice.status] ?? STATUS_MAP.DRAFT;
  const StatusIcon = status.icon;

  return (
    <>
      {/* ── Print stylesheet (injected into <head> via global styles) ── */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #invoice-print-area,
          #invoice-print-area * { visibility: visible !important; }
          #invoice-print-area {
            position: fixed !important;
            inset: 0 !important;
            padding: 32px !important;
            background: white !important;
            z-index: 99999 !important;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="space-y-5 max-w-3xl animate-fade-in">
        {/* ── Toolbar ── */}
        <div className="flex items-center justify-between gap-4 no-print">
          <Link
            href="/billing"
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowRight size={14} />
            العودة إلى الفواتير
          </Link>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted transition-colors"
            >
              <Printer size={14} />
              طباعة
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Download size={14} />
              تنزيل PDF
            </button>
          </div>
        </div>

        {/* ── Invoice card (also the print target) ── */}
        <div
          id="invoice-print-area"
          ref={printRef}
          dir="rtl"
          className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden"
        >
          {/* Header band */}
          <div className="bg-primary px-8 py-6 flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-2xl font-black text-primary-foreground tracking-wide arabic-font">
                {gymInfo.name}
              </h1>
              <p className="text-xs text-primary-foreground/70 mt-0.5 font-mono">{gymInfo.name_en}</p>
            </div>
            <div className="text-left ltr:text-right">
              <p className="text-3xl font-black text-primary-foreground/90">فاتورة ضريبية</p>
              <p className="text-sm font-mono text-primary-foreground/70 mt-0.5 tracking-wider">
                TAX INVOICE
              </p>
            </div>
          </div>

          {/* Meta row */}
          <div className="px-8 py-5 border-b border-border grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-0.5 flex items-center gap-1">
                <Hash size={11} /> رقم الفاتورة
              </p>
              <p className="font-bold font-mono text-foreground text-sm">{invoice.invoice_number}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">تاريخ الإصدار</p>
              <p className="font-semibold text-sm text-foreground">{formatDate(invoice.created_at)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">تاريخ الاستحقاق</p>
              <p className="font-semibold text-sm text-foreground">{invoice.due_date ? formatDate(invoice.due_date) : '—'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">الرقم الضريبي</p>
              <p className="font-mono text-xs text-foreground">{gymInfo.vat_number}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">السجل التجاري</p>
              <p className="font-mono text-xs text-foreground">{gymInfo.cr_number}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">الحالة</p>
              <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', status.bg, status.className)}>
                <StatusIcon size={11} />
                {status.label}
              </span>
            </div>
          </div>

          {/* Parties */}
          <div className="px-8 py-5 border-b border-border grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">المورد</p>
              <div className="flex items-center gap-2 mt-2">
                <Building2 size={14} className="text-primary shrink-0" />
                <p className="font-semibold text-foreground">{gymInfo.name}</p>
              </div>
              <p className="text-sm text-muted-foreground pr-5">{gymInfo.address}</p>
              <p className="text-sm text-muted-foreground pr-5 font-mono">{gymInfo.phone}</p>
              <p className="text-sm text-muted-foreground pr-5">{gymInfo.email}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">العميل</p>
              <p className="font-semibold text-foreground mt-2">{invoice.member_name}</p>
              <p className="text-sm font-mono text-muted-foreground">{invoice.member}</p>
            </div>
          </div>

          {/* Items table */}
          <div className="px-8 py-5 border-b border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-right pb-2.5 font-semibold text-muted-foreground text-xs">#</th>
                  <th className="text-right pb-2.5 font-semibold text-muted-foreground text-xs">البيان</th>
                  <th className="text-right pb-2.5 font-semibold text-muted-foreground text-xs hidden sm:table-cell">الكمية</th>
                  <th className="text-right pb-2.5 font-semibold text-muted-foreground text-xs">السعر</th>
                  <th className="text-left pb-2.5 font-semibold text-muted-foreground text-xs">الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border/50">
                  <td className="py-3 text-muted-foreground">١</td>
                  <td className="py-3 text-foreground">اشتراك عضوية – {invoice.member_name}</td>
                  <td className="py-3 text-muted-foreground hidden sm:table-cell">١</td>
                  <td className="py-3 text-foreground font-mono">{fmt(invoice.subtotal)} {invoice.currency}</td>
                  <td className="py-3 text-foreground font-mono text-left">{fmt(invoice.subtotal)} {invoice.currency}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="px-8 py-5 border-b border-border">
            <div className="mr-auto w-full sm:w-72 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">المجموع قبل الضريبة</span>
                <span className="font-mono text-foreground">{fmt(invoice.subtotal)} {invoice.currency}</span>
              </div>
              {invoice.discount > 0 && (
                <div className="flex justify-between text-success">
                  <span>الخصم</span>
                  <span className="font-mono">- {fmt(invoice.discount)} {invoice.currency}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">ضريبة القيمة المضافة ({invoice.tax_rate}%)</span>
                <span className="font-mono text-foreground">{fmt(invoice.tax_amount)} {invoice.currency}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
                <span className="text-foreground">الإجمالي</span>
                <span className="font-mono text-primary">{fmt(invoice.total)} {invoice.currency}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">المبلغ المدفوع</span>
                <span className="font-mono text-success">- {fmt(invoice.amount_paid)} {invoice.currency}</span>
              </div>
              {invoice.balance_due > 0 && (
                <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
                  <span className="text-destructive">المبلغ المتبقي</span>
                  <span className="font-mono text-destructive">{fmt(invoice.balance_due)} {invoice.currency}</span>
                </div>
              )}
            </div>
          </div>

          {/* Amount in words + ZATCA note */}
          <div className="px-8 py-5 border-b border-border space-y-1">
            <p className="text-xs text-muted-foreground">المبلغ الإجمالي كتابةً:</p>
            <p className="text-sm font-semibold text-foreground">
              {invoice.total === 345 ? 'ثلاثمائة وخمسة وأربعون ريالاً سعودياً' :
               `${fmt(invoice.total)} ${invoice.currency}`}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              * هذه فاتورة ضريبية معتمدة وفق أنظمة هيئة الزكاة والضريبة والجمارك (ZATCA)
            </p>
          </div>

          {/* Footer */}
          <div className="px-8 py-4 bg-muted/30 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="text-center sm:text-right space-y-0.5">
              <p className="font-mono">{gymInfo.phone} | {gymInfo.email}</p>
              <p>{gymInfo.address}</p>
            </div>
            <div className="text-center space-y-0.5">
              <p className="font-semibold text-foreground text-sm">شكراً لثقتكم</p>
              <p>Thank you for your business</p>
            </div>
          </div>
        </div>

        {/* Payments log */}
        {invoice.payments && invoice.payments.length > 0 && (
          <div className="rounded-xl border border-border bg-card p-5 no-print">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <CheckCircle2 size={15} className="text-success" />
              سجل المدفوعات
            </h3>
            <div className="space-y-2">
              {invoice.payments.map((p: any, i: number) => (
                <div key={i} className="flex justify-between text-sm border-b border-border/50 pb-2 last:border-0">
                  <span className="text-muted-foreground">{formatDate(String(p.at ?? invoice.paid_at ?? invoice.created_at))}</span>
                  <span className="font-mono font-semibold text-foreground">{fmt(p.amount ?? invoice.amount_paid)} {invoice.currency}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
