'use client';

import { motion } from 'framer-motion';
import { Receipt, Download } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/auth.store';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { MOCK_PORTAL_INVOICES } from '@/lib/mock-data';
import type { Invoice } from '@atlascore/shared';

const STATUS_COLOR: Record<string, string> = {
  PAID: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400',
  PENDING: 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-400',
  OVERDUE: 'bg-red-100 dark:bg-red-900/40 text-red-600',
  CANCELLED: 'bg-gray-100 dark:bg-gray-800 text-gray-500',
};
const STATUS_LABEL: Record<string, string> = {
  PAID: 'مدفوع', PENDING: 'معلق', OVERDUE: 'متأخر', CANCELLED: 'ملغي',
};

export default function PortalInvoices() {
  const { isGuest } = useAuthStore();

  const { data: meData } = useQuery({
    queryKey: ['portal-me'],
    queryFn:  () => apiClient.members.me(),
    staleTime: 60_000,
    enabled: !isGuest,
  });

  const invoices: Invoice[] = isGuest
    ? (MOCK_PORTAL_INVOICES as unknown as Invoice[])
    : (meData?.invoices ?? []);

  const totalPaid = invoices
    .filter(inv => inv.status === 'PAID')
    .reduce((sum, inv) => sum + inv.total, 0);

  const handleDownload = (inv: Invoice) => {
    toast.info(`تنزيل ${inv.invoice_number ?? inv.id}`, {
      description: 'في وضع العرض التجريبي لا يمكن تنزيل الفاتورة',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
          <Receipt size={20} className="text-emerald-500" />
          فواتيري
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">سجل مدفوعات اشتراكاتك</p>
      </div>

      {/* Summary */}
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-border bg-card p-5 flex items-center justify-between"
      >
        <div>
          <p className="text-sm text-muted-foreground">إجمالي المدفوع</p>
          <p className="text-3xl font-bold text-foreground">
            {totalPaid.toLocaleString('ar-SA')}
            <span className="text-base font-normal text-muted-foreground mr-1">ر.س</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted-foreground">{invoices.length} فاتورة</p>
          {invoices.filter(i => i.status === 'PAID').length === invoices.length && invoices.length > 0 && (
            <p className="text-sm font-medium text-emerald-600">جميعها مدفوعة ✓</p>
          )}
        </div>
      </motion.div>

      {/* Invoices */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="rounded-2xl border border-border bg-card overflow-hidden"
      >
        <div className="hidden sm:grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 text-xs font-medium text-muted-foreground border-b border-border bg-muted/30">
          <span>رقم الفاتورة</span><span>التاريخ</span><span>الوصف</span><span>المبلغ</span><span />
        </div>
        <div className="divide-y divide-border">
          {invoices.length === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">لا توجد فواتير</p>
          )}
          {invoices.map((inv, i) => (
            <motion.div
              key={inv.id ?? i}
              initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
              className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] gap-2 sm:gap-4 px-5 py-4 items-center hover:bg-muted/30 transition-colors"
            >
              <div>
                <p className="text-sm font-mono font-medium text-foreground">{inv.invoice_number ?? inv.id}</p>
                <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[inv.status] ?? STATUS_COLOR.PAID}`}>
                  {STATUS_LABEL[inv.status] ?? inv.status}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                {new Date(inv.paid_at ?? inv.created_at).toLocaleDateString('ar-SA')}
              </p>
              <p className="text-sm text-muted-foreground">—</p>
              <p className="text-sm font-semibold text-foreground">
                {inv.total.toLocaleString('ar-SA')} <span className="text-xs font-normal text-muted-foreground">{inv.currency}</span>
              </p>
              <button
                onClick={() => handleDownload(inv)}
                className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <Download size={13} />
                <span className="hidden sm:inline">تنزيل</span>
              </button>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

