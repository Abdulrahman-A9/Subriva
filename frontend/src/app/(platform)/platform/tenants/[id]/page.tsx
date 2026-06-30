'use client';

import { use, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Building2,
  Users,
  UserCog,
  DollarSign,
  CalendarDays,
  Mail,
  MapPin,
  ExternalLink,
  ShieldBan,
  ShieldCheck,
  RotateCcw,
  AlertTriangle,
  X,
  Activity,
  Settings2,
  CreditCard,
  CheckCircle2,
  Clock,
  Hash,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { cn, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { MOCK_TENANTS, MOCK_INVOICES, MOCK_SAAS_PLANS } from '@/lib/mock-data';

// ── helpers ───────────────────────────────────────────────────────────────────
const STATUS_COLOR: Record<string, string> = {
  ACTIVE:    'bg-success/10 text-success',
  TRIAL:     'bg-primary/10 text-primary',
  SUSPENDED: 'bg-destructive/10 text-destructive',
};
const STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'نشط', TRIAL: 'تجريبي', SUSPENDED: 'موقوف',
};
const PLAN_COLOR: Record<string, string> = {
  'أساسية':    'bg-muted text-muted-foreground',
  'احترافية': 'bg-primary/10 text-primary',
  'مؤسسية':   'bg-warning/10 text-warning',
};

const fmt = (n: number) => n.toLocaleString('ar-SA');

function StatCard({ icon: Icon, label, value, sub, color = 'text-primary' }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string; color?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 flex items-start gap-4">
      <div className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted', color)}>
        <Icon size={16} />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xl font-bold text-foreground mt-0.5">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

const TABS = [
  { id: 'overview', label: 'نظرة عامة',  icon: Activity },
  { id: 'billing',  label: 'الفوترة',    icon: CreditCard },
  { id: 'settings', label: 'الإعدادات',  icon: Settings2 },
];

// Mock billing history per tenant
const MOCK_TENANT_INVOICES = [
  { id: 'ti1', month: 'فبراير 2026', amount: 399, status: 'PAID',    paid_at: '2026-02-01' },
  { id: 'ti2', month: 'يناير 2026',  amount: 399, status: 'PAID',    paid_at: '2026-01-01' },
  { id: 'ti3', month: 'ديسمبر 2025', amount: 399, status: 'PAID',    paid_at: '2025-12-01' },
  { id: 'ti4', month: 'نوفمبر 2025', amount: 399, status: 'PAID',    paid_at: '2025-11-01' },
  { id: 'ti5', month: 'أكتوبر 2025', amount: 399, status: 'PAID',    paid_at: '2025-10-01' },
];

const INV_STATUS: Record<string, { label: string; className: string }> = {
  PAID:    { label: 'مدفوعة', className: 'bg-success/10 text-success' },
  OVERDUE: { label: 'متأخرة', className: 'bg-destructive/10 text-destructive' },
  PENDING: { label: 'في الانتظار', className: 'bg-warning/10 text-warning' },
};

export default function TenantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { isGuest } = useAuthStore();
  const [tab, setTab] = useState('overview');
  const [confirmModal, setConfirmModal] = useState<null | 'suspend' | 'activate' | 'reset'>(null);

  const { data: tenant, isLoading } = useQuery({
    queryKey: ['tenant', id],
    queryFn: () =>
      isGuest
        ? Promise.resolve(MOCK_TENANTS.find((t) => t.id === id) ?? MOCK_TENANTS[0])
        : Promise.resolve(MOCK_TENANTS.find((t) => t.id === id) ?? MOCK_TENANTS[0]),
  });

  const plan = MOCK_SAAS_PLANS.find(p => p.id === tenant?.plan_id);

  const handleAction = (action: 'suspend' | 'activate' | 'reset') => {
    setConfirmModal(null);
    if (isGuest) {
      const labels: Record<string, string> = {
        suspend: 'تعليق النادي',
        activate: 'تفعيل النادي',
        reset: 'إعادة تعيين كلمة المرور',
      };
      toast.info(labels[action], { description: 'في وضع العرض التجريبي لا يمكن تنفيذ هذه العملية' });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 rounded-full border-4 border-amber-500 border-t-transparent animate-spin" />
      </div>
    );
  }
  if (!tenant) return <p className="text-center text-muted-foreground py-20">النادي غير موجود</p>;

  const isActive    = tenant.status === 'ACTIVE';
  const isTrial     = tenant.status === 'TRIAL';
  const isSuspended = tenant.status === 'SUSPENDED';

  return (
    <div className="space-y-5 max-w-4xl animate-fade-in">
      {/* Back */}
      <Link href="/platform/tenants" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowRight size={14} />
        العودة إلى الأندية
      </Link>

      {/* Header card */}
      <div className="rounded-2xl border border-border bg-card p-6 flex flex-col sm:flex-row gap-5 items-start">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900/30 text-amber-600 text-2xl font-black">
          {tenant.name.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-foreground">{tenant.name}</h1>
            <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', STATUS_COLOR[tenant.status])}>
              {STATUS_LABEL[tenant.status]}
            </span>
            <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', PLAN_COLOR[tenant.plan])}>
              {tenant.plan}
            </span>
          </div>
          <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><Hash size={12}/><span className="font-mono">{tenant.slug}</span></span>
            <span className="flex items-center gap-1.5"><MapPin size={12}/>{tenant.city}</span>
            <span className="flex items-center gap-1.5"><Mail size={12}/>{tenant.admin_email}</span>
            <span className="flex items-center gap-1.5"><CalendarDays size={12}/>منذ {formatDate(tenant.created_at)}</span>
          </div>
          {isTrial && tenant.trial_end && (
            <p className="mt-2 text-xs text-warning flex items-center gap-1">
              <Clock size={11}/>
              التجربة تنتهي في {formatDate(tenant.trial_end)}
            </p>
          )}
        </div>
        {/* Quick actions */}
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={() => toast.info('فتح لوحة النادي', { description: 'في وضع العرض التجريبي' })}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            <ExternalLink size={12}/>
            فتح اللوحة
          </button>
          {(isActive || isTrial) ? (
            <button
              onClick={() => setConfirmModal('suspend')}
              className="flex items-center gap-1.5 rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/20 transition-colors"
            >
              <ShieldBan size={12}/>
              تعليق
            </button>
          ) : (
            <button
              onClick={() => setConfirmModal('activate')}
              className="flex items-center gap-1.5 rounded-lg bg-success/10 border border-success/20 px-3 py-2 text-xs font-medium text-success hover:bg-success/20 transition-colors"
            >
              <ShieldCheck size={12}/>
              تفعيل
            </button>
          )}
          <button
            onClick={() => setConfirmModal('reset')}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            <RotateCcw size={12}/>
            إعادة كلمة المرور
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={Users}      label="الأعضاء"        value={fmt(tenant.members)}            color="text-primary" />
        <StatCard icon={UserCog}    label="الموظفون"       value={fmt(tenant.staff)}              color="text-amber-500" />
        <StatCard icon={DollarSign} label="MRR الشهري"     value={`${fmt(tenant.mrr)} ر.س`}        color="text-success" />
        <StatCard icon={Building2}  label="الباقة الحالية" value={tenant.plan}                    color="text-warning" />
      </div>

      {/* Tabs */}
      <div className="border-b border-border flex gap-0">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium border-b-2 transition-colors',
              tab === t.id
                ? 'border-amber-500 text-amber-500'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            <t.icon size={14} />
            {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* ── Overview tab ── */}
        {tab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Subscription details */}
              <div className="rounded-xl border border-border bg-card p-5 space-y-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <CreditCard size={14} className="text-amber-500" />
                  تفاصيل الباقة
                </h3>
                {plan ? (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">الباقة</span>
                      <span className="font-semibold text-foreground">{plan.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">السعر الشهري</span>
                      <span className="font-mono text-foreground">{plan.price_monthly} ر.س</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">الحد الأقصى للأعضاء</span>
                      <span className="font-mono text-foreground">{plan.max_members === -1 ? 'غير محدود' : plan.max_members}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">الحد الأقصى للموظفين</span>
                      <span className="font-mono text-foreground">{plan.max_staff === -1 ? 'غير محدود' : plan.max_staff}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">التخزين</span>
                      <span className="font-mono text-foreground">{plan.max_storage_gb} GB</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">لا توجد بيانات باقة</p>
                )}
              </div>

              {/* Usage */}
              <div className="rounded-xl border border-border bg-card p-5 space-y-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Activity size={14} className="text-amber-500" />
                  الاستخدام
                </h3>
                <div className="space-y-3">
                  {plan && plan.max_members > 0 && (
                    <div>
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>الأعضاء</span>
                        <span>{tenant.members} / {plan.max_members}</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${Math.min((tenant.members / plan.max_members) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {plan && plan.max_staff > 0 && (
                    <div>
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>الموظفون</span>
                        <span>{tenant.staff} / {plan.max_staff}</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-500 transition-all"
                          style={{ width: `${Math.min((tenant.staff / plan.max_staff) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Plan features */}
            {plan && (
              <div className="rounded-xl border border-border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3">مميزات الباقة المشمولة</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {plan.features.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 size={13} className="text-success shrink-0" />
                      {f}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ── Billing tab ── */}
        {tab === 'billing' && (
          <motion.div
            key="billing"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">سجل المدفوعات</h3>
                <span className="text-xs text-muted-foreground">آخر 5 دورات</span>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-right py-2.5 px-4 font-medium text-muted-foreground text-xs">الشهر</th>
                    <th className="text-right py-2.5 px-4 font-medium text-muted-foreground text-xs">المبلغ</th>
                    <th className="text-right py-2.5 px-4 font-medium text-muted-foreground text-xs hidden sm:table-cell">تاريخ الدفع</th>
                    <th className="text-right py-2.5 px-4 font-medium text-muted-foreground text-xs">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {MOCK_TENANT_INVOICES.map(inv => {
                    const s = INV_STATUS[inv.status] ?? INV_STATUS.PENDING;
                    return (
                      <tr key={inv.id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-3 px-4 text-foreground">{inv.month}</td>
                        <td className="py-3 px-4 font-mono text-foreground">{inv.amount} ر.س</td>
                        <td className="py-3 px-4 text-muted-foreground hidden sm:table-cell">{formatDate(inv.paid_at)}</td>
                        <td className="py-3 px-4">
                          <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium', s.className)}>
                            <CheckCircle2 size={10} />
                            {s.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* ── Settings tab ── */}
        {tab === 'settings' && (
          <motion.div
            key="settings"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-4"
          >
            {/* Change plan */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-4">
              <h3 className="text-sm font-semibold text-foreground">تغيير الباقة</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {MOCK_SAAS_PLANS.map(p => (
                  <button
                    key={p.id}
                    onClick={() => toast.info(`تغيير باقة ${tenant.name} إلى ${p.name}`, { description: 'في وضع العرض التجريبي' })}
                    className={cn(
                      'rounded-xl border p-4 text-right transition-all hover:shadow-md',
                      tenant.plan_id === p.id
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20'
                        : 'border-border bg-muted/20 hover:bg-muted/40',
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold text-foreground">{p.name}</span>
                      {tenant.plan_id === p.id && <span className="text-xs text-amber-500 font-medium">الحالية</span>}
                    </div>
                    <p className="text-lg font-black text-foreground">{p.price_monthly} <span className="text-xs font-normal text-muted-foreground">ر.س/شهر</span></p>
                  </button>
                ))}
              </div>
            </div>

            {/* Danger zone */}
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-destructive flex items-center gap-2">
                <AlertTriangle size={14}/>
                منطقة الخطر
              </h3>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => setConfirmModal('suspend')}
                  className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-card px-4 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <ShieldBan size={13}/>
                  تعليق النادي
                </button>
                <button
                  onClick={() => toast.info('حذف النادي', { description: 'هذه العملية غير متاحة في وضع العرض التجريبي' })}
                  className="flex items-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-white hover:bg-destructive/90 transition-colors"
                >
                  <X size={13}/>
                  حذف النادي نهائياً
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Confirm modal ── */}
      <AnimatePresence>
        {confirmModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm rounded-2xl border border-border bg-card shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  {confirmModal === 'suspend' && <><ShieldBan size={15} className="text-destructive"/> تعليق النادي</>}
                  {confirmModal === 'activate' && <><ShieldCheck size={15} className="text-success"/> تفعيل النادي</>}
                  {confirmModal === 'reset' && <><RotateCcw size={15} className="text-primary"/> إعادة كلمة المرور</>}
                </h3>
                <button onClick={() => setConfirmModal(null)} className="text-muted-foreground hover:text-foreground">
                  <X size={16}/>
                </button>
              </div>
              <div className="p-6">
                <p className="text-sm text-muted-foreground">
                  {confirmModal === 'suspend' && `هل أنت متأكد من تعليق نادي "${tenant.name}"؟ سيتم منع المستخدمين من الدخول.`}
                  {confirmModal === 'activate' && `هل تريد إعادة تفعيل نادي "${tenant.name}"؟`}
                  {confirmModal === 'reset' && `سيتم إرسال رابط إعادة تعيين كلمة المرور إلى ${tenant.admin_email}.`}
                </p>
              </div>
              <div className="flex gap-3 justify-end px-6 pb-5">
                <button
                  onClick={() => setConfirmModal(null)}
                  className="rounded-lg border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors"
                >
                  إلغاء
                </button>
                <button
                  onClick={() => handleAction(confirmModal as 'suspend' | 'activate' | 'reset')}
                  className={cn(
                    'rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors',
                    confirmModal === 'suspend' ? 'bg-destructive hover:bg-destructive/90' :
                    confirmModal === 'activate' ? 'bg-success hover:bg-success/90' :
                    'bg-primary hover:bg-primary/90',
                  )}
                >
                  تأكيد
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
