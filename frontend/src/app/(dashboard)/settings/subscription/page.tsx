'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  X,
  Crown,
  Zap,
  Calendar,
  CreditCard,
  Building2,
  Mail,
  Phone,
  FileText,
  RefreshCw,
  AlertTriangle,
  ChevronDown,
  Check,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { usePlanStore } from '@/stores/plan.store';
import type { PlanId } from '@/lib/plans';
import {
  SUBRIVE_PLANS,
  PLAN_ORDER,
  getPlanRank,
  FEATURE_MATRIX,
} from '@/lib/plans';

// ── Status badge ──────────────────────────────────────────────────────────────
const STATUS_STYLES = {
  ACTIVE:    { label: 'نشط',          className: 'bg-success/10 text-success border-success/20' },
  TRIALING:  { label: 'تجربة مجانية', className: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
  PAST_DUE:  { label: 'دفعة متأخرة',  className: 'bg-destructive/10 text-destructive border-destructive/20' },
  CANCELLED: { label: 'ملغى',         className: 'bg-muted text-muted-foreground border-border' },
  SUSPENDED: { label: 'موقوف',        className: 'bg-warning/10 text-warning border-warning/20' },
};

function FeatureRow({ label, val }: { label: string; val: boolean | string }) {
  if (typeof val === 'string') {
    return <span className="text-xs font-medium text-foreground text-center">{val}</span>;
  }
  return val
    ? <CheckCircle2 size={14} className="text-success mx-auto" />
    : <X size={12} className="text-muted-foreground/30 mx-auto" />;
}

// ── Plan change modal ─────────────────────────────────────────────────────────
function PlanChangeModal({
  open,
  currentPlanId,
  onSelect,
  onClose,
}: {
  open: boolean;
  currentPlanId: PlanId;
  onSelect: (id: PlanId) => void;
  onClose: () => void;
}) {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const currentRank = getPlanRank(currentPlanId);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm overflow-y-auto py-8 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-5xl rounded-2xl border border-border bg-background shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <div>
            <h2 className="text-lg font-bold text-foreground">اختر باقتك الجديدة</h2>
            <p className="text-sm text-muted-foreground mt-0.5">باقتك الحالية: {SUBRIVE_PLANS[currentPlanId].name}</p>
          </div>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-muted transition-colors">
            <X size={18} className="text-muted-foreground" />
          </button>
        </div>

        {/* Billing toggle */}
        <div className="flex justify-center py-5 border-b border-border">
          <div className="flex rounded-xl border border-border bg-muted/30 p-1 gap-1">
            {(['monthly', 'yearly'] as const).map((c) => (
              <button
                key={c}
                onClick={() => setBilling(c)}
                className={cn(
                  'rounded-lg px-5 py-2 text-sm font-medium transition-all',
                  billing === c ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {c === 'monthly' ? 'شهري' : 'سنوي'}
                {c === 'yearly' && (
                  <span className="mr-2 rounded-full bg-success/10 text-success text-xs px-1.5 py-0.5 font-bold">وفّر 15%</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Plans grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-6">
          {PLAN_ORDER.map((planId) => {
            const plan = SUBRIVE_PLANS[planId];
            const rank = getPlanRank(planId);
            const isCurrent = planId === currentPlanId;
            const price = billing === 'yearly'
              ? (plan.priceMonthly === 0 ? null : Math.round(plan.priceYearly / 12))
              : (plan.priceMonthly === 0 ? null : plan.priceMonthly);

            return (
              <div
                key={planId}
                className={cn(
                  'relative rounded-2xl border-2 p-5 flex flex-col gap-4 transition-all',
                  isCurrent ? 'border-primary/60 bg-primary/5' : `${plan.borderClass} ${plan.bgClass}`,
                  plan.popular && !isCurrent && 'ring-2 ring-primary/30'
                )}
              >
                {plan.badge && (
                  <div
                    className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-0.5 text-xs font-bold text-white"
                    style={{ background: plan.color }}
                  >
                    {plan.badge}
                  </div>
                )}

                <div>
                  <p className="text-lg font-bold text-foreground flex items-center gap-2">
                    {plan.icon} {plan.name}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{plan.description}</p>
                </div>

                <div>
                  {price === null ? (
                    <p className="text-xl font-bold text-foreground">اتصل بنا</p>
                  ) : (
                    <p className="text-2xl font-black text-foreground">
                      {price}
                      <span className="text-sm font-normal text-muted-foreground"> ر.س/شهر</span>
                    </p>
                  )}
                  {billing === 'yearly' && price !== null && (
                    <p className="text-xs text-success mt-0.5">يُدفع {plan.priceYearly} ر.س سنوياً</p>
                  )}
                </div>

                <ul className="space-y-1.5 flex-1">
                  {plan.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs text-foreground">
                      <Check size={12} className="mt-0.5 text-success flex-shrink-0" />
                      {h}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => !isCurrent && onSelect(planId)}
                  disabled={isCurrent}
                  className={cn(
                    'w-full rounded-xl py-2.5 text-sm font-semibold transition-all',
                    isCurrent
                      ? 'bg-primary/10 text-primary cursor-default'
                      : planId === 'enterprise'
                        ? 'bg-purple-500 text-white hover:bg-purple-600'
                        : plan.popular
                          ? 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20'
                          : rank < currentRank
                            ? 'border border-border text-muted-foreground hover:bg-muted'
                            : 'border border-border text-foreground hover:bg-muted'
                  )}
                >
                  {isCurrent
                    ? '✓ باقتك الحالية'
                    : planId === 'enterprise'
                      ? 'تواصل معنا'
                      : rank > currentRank
                        ? `ترقية إلى ${plan.name}`
                        : `التحويل إلى ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Feature comparison table */}
        <div className="border-t border-border p-6">
          <p className="text-sm font-semibold text-foreground mb-4">مقارنة الميزات التفصيلية</p>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground text-xs w-48">الميزة</th>
                  {PLAN_ORDER.map((pid) => (
                    <th key={pid} className={cn('py-3 px-3 text-center text-xs font-semibold w-24', SUBRIVE_PLANS[pid].accentClass)}>
                      {SUBRIVE_PLANS[pid].icon} {SUBRIVE_PLANS[pid].name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {FEATURE_MATRIX.map((row) => (
                  <tr key={row.label} className="hover:bg-muted/20">
                    <td className="py-2.5 px-4 text-xs text-foreground">{row.label}</td>
                    <td className="py-2.5 px-3"><FeatureRow label={row.label} val={row.basic} /></td>
                    <td className="py-2.5 px-3"><FeatureRow label={row.label} val={row.pro} /></td>
                    <td className="py-2.5 px-3"><FeatureRow label={row.label} val={row.elite} /></td>
                    <td className="py-2.5 px-3"><FeatureRow label={row.label} val={row.enterprise} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ── Cancel confirmation modal ─────────────────────────────────────────────────
function CancelModal({ open, onConfirm, onClose }: { open: boolean; onConfirm: () => void; onClose: () => void }) {
  const [checked, setChecked] = useState(false);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle size={18} className="text-destructive" />
          </div>
          <div>
            <h3 className="font-bold text-foreground">تأكيد إلغاء الاشتراك</h3>
            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
              سيتوقف نظامك عن العمل في نهاية الدورة الحالية. جميع بياناتك ستُحفظ لـ 90 يوماً.
            </p>
          </div>
        </div>
        <div className="rounded-xl bg-destructive/5 border border-destructive/20 p-4 space-y-2 text-sm text-destructive">
          <p>• لن تتمكن من إضافة أعضاء أو فواتير جديدة</p>
          <p>• ستفقد وصولك لجميع مميزات النظام</p>
          <p>• تُمسح البيانات بعد 90 يوماً نهائياً</p>
        </div>
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)}
            className="h-4 w-4 rounded border-border accent-destructive" />
          <span className="text-sm text-foreground">فهمت العواقب وأريد المتابعة</span>
        </label>
        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">
            تراجع
          </button>
          <button
            disabled={!checked}
            onClick={() => { onConfirm(); onClose(); }}
            className="rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-white hover:bg-destructive/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            إلغاء الاشتراك نهائياً
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function SubscriptionPage() {
  const { contract, upgradePlan, cancelSubscription, renewSubscription, setDemoPlan } = usePlanStore();
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showFeatureMatrix, setShowFeatureMatrix] = useState(false);

  const currentPlan = SUBRIVE_PLANS[contract.planId];
  const statusStyle = STATUS_STYLES[contract.status] ?? STATUS_STYLES.ACTIVE;

  const trialDaysLeft = contract.trialEndDate
    ? Math.max(0, Math.ceil((new Date(contract.trialEndDate).getTime() - Date.now()) / 86400000))
    : null;

  const handlePlanSelect = (planId: PlanId) => {
    if (planId === 'enterprise') {
      toast.info('سيتواصل معك فريق SubRive.Gym لترتيب الباقة المخصصة');
      setShowPlanModal(false);
      return;
    }
    upgradePlan(planId);
    const newPlan = SUBRIVE_PLANS[planId];
    const rank = getPlanRank(planId);
    const currentRank = getPlanRank(contract.planId);
    toast.success(
      rank >= currentRank
        ? `🎉 تم الترقية إلى باقة ${newPlan.name} بنجاح`
        : `تم التحويل إلى باقة ${newPlan.name}`,
      { description: 'في وضع العرض التجريبي — تغييراتك محلية فقط' }
    );
    setShowPlanModal(false);
  };

  const handleCancel = () => {
    cancelSubscription();
    toast.error('تم إلغاء الاشتراك', { description: 'ستظل بياناتك محفوظة لمدة 90 يوماً' });
  };

  const handleRenew = () => {
    renewSubscription();
    toast.success('تم تفعيل الاشتراك من جديد');
  };

  return (
    <>
      <PlanChangeModal
        open={showPlanModal}
        currentPlanId={contract.planId}
        onSelect={handlePlanSelect}
        onClose={() => setShowPlanModal(false)}
      />
      <CancelModal
        open={showCancelModal}
        onConfirm={handleCancel}
        onClose={() => setShowCancelModal(false)}
      />

      <div className="space-y-6 max-w-4xl animate-fade-in">
        {/* Back */}
        <Link href="/settings" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowRight size={14} />
          العودة إلى الإعدادات
        </Link>

        {/* Page title */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Crown size={22} className="text-primary" />
              إدارة اشتراك SubRive.Gym
            </h1>
            <p className="text-sm text-muted-foreground mt-1">عقدك، باقتك، وبيانات نادي الفجر للياقة</p>
          </div>
          {/* Demo plan switcher */}
          <div className="flex items-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
            <Sparkles size={12} />
            تجربة الباقات:
            {PLAN_ORDER.map((pid) => (
              <button
                key={pid}
                onClick={() => { setDemoPlan(pid); toast.info(`تم تغيير الباقة إلى "${SUBRIVE_PLANS[pid].name}" للعرض`); }}
                className={cn(
                  'rounded-md px-2 py-0.5 font-medium transition-colors',
                  contract.planId === pid ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-muted-foreground'
                )}
              >
                {SUBRIVE_PLANS[pid].name}
              </button>
            ))}
          </div>
        </div>

        {/* Trial banner */}
        {contract.status === 'TRIALING' && trialDaysLeft !== null && (
          <div className="rounded-xl border border-blue-400/30 bg-blue-500/10 p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <Zap size={18} className="text-blue-500 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                  تجربة مجانية — {trialDaysLeft} {trialDaysLeft === 1 ? 'يوم' : 'أيام'} متبقية
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  تنتهي في {contract.trialEndDate} — اشترك الآن لتحافظ على كل بياناتك
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowPlanModal(true)}
              className="flex items-center gap-1.5 rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 transition-colors"
            >
              <Zap size={13} />
              اشترك الآن
            </button>
          </div>
        )}

        {/* Cancelled banner */}
        {contract.status === 'CANCELLED' && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <AlertTriangle size={18} className="text-destructive flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-destructive">الاشتراك ملغى</p>
                <p className="text-xs text-muted-foreground mt-0.5">بياناتك محفوظة. يمكنك إعادة التفعيل في أي وقت.</p>
              </div>
            </div>
            <button
              onClick={handleRenew}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <RefreshCw size={13} />
              إعادة تفعيل
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* ── Current Plan Card ── */}
          <div
            className={cn(
              'lg:col-span-2 rounded-2xl border-2 p-6 space-y-5',
              currentPlan.borderClass, currentPlan.bgClass
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">باقتك الحالية</p>
                <p className="text-2xl font-black text-foreground flex items-center gap-2">
                  {currentPlan.icon} {currentPlan.name}
                  {currentPlan.badge && (
                    <span
                      className="text-xs font-bold rounded-full px-2.5 py-0.5 text-white"
                      style={{ background: currentPlan.color }}
                    >
                      {currentPlan.badge}
                    </span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground mt-1">{currentPlan.description}</p>
              </div>
              <span className={cn('rounded-full border text-xs font-semibold px-3 py-1 shrink-0', statusStyle.className)}>
                {statusStyle.label}
              </span>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-2">
              {currentPlan.priceMonthly === 0 ? (
                <p className="text-3xl font-black text-foreground">اتفاقية خاصة</p>
              ) : (
                <>
                  <p className="text-3xl font-black text-foreground">
                    {contract.billingCycle === 'yearly'
                      ? Math.round(currentPlan.priceYearly / 12)
                      : currentPlan.priceMonthly}
                  </p>
                  <p className="text-muted-foreground">ر.س / شهر</p>
                </>
              )}
              <span className="text-xs rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
                {contract.billingCycle === 'monthly' ? 'يُدفع شهرياً' : 'يُدفع سنوياً'}
              </span>
            </div>

            {/* Highlights */}
            <div className="grid grid-cols-2 gap-2">
              {currentPlan.highlights.map((h) => (
                <div key={h} className="flex items-center gap-2 text-sm text-foreground">
                  <Check size={13} className="text-success flex-shrink-0" />
                  {h}
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-3 pt-2 border-t border-border/50">
              {contract.status !== 'CANCELLED' && (
                <>
                  <button
                    onClick={() => setShowPlanModal(true)}
                    className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
                  >
                    <ArrowUpRight size={14} />
                    تغيير الباقة
                  </button>
                  <button
                    onClick={() => setShowCancelModal(true)}
                    className="flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-sm text-muted-foreground hover:text-destructive hover:border-destructive/40 transition-colors"
                  >
                    إلغاء الاشتراك
                  </button>
                </>
              )}
              {contract.status === 'CANCELLED' && (
                <button
                  onClick={handleRenew}
                  className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-all"
                >
                  <RefreshCw size={14} />
                  إعادة تفعيل الاشتراك
                </button>
              )}
            </div>
          </div>

          {/* ── Contract Details Card ── */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <p className="text-sm font-semibold text-foreground flex items-center gap-2">
              <FileText size={15} className="text-primary" />
              بيانات العقد
            </p>
            <div className="space-y-3 text-sm">
              {[
                { label: 'رقم العقد',      value: contract.contractNumber, mono: true },
                { label: 'تاريخ التسجيل', value: contract.registrationDate },
                { label: 'بدء العقد',      value: contract.startDate },
                { label: 'تجديد القادم',   value: contract.renewalDate },
                { label: 'المبلغ القادم',  value: contract.nextBillingAmount === 0 ? 'بالتفاوض' : `${contract.nextBillingAmount} ر.س`, mono: contract.nextBillingAmount > 0 },
              ].map(({ label, value, mono }) => (
                <div key={label} className="flex justify-between items-center gap-2">
                  <span className="text-muted-foreground shrink-0">{label}</span>
                  <span className={cn('text-foreground font-medium truncate', mono && 'font-mono text-xs')}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Gym Registration Info ── */}
        <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Building2 size={15} className="text-primary" />
              بيانات النادي المسجّلة
            </p>
            <Link href="/settings" className="text-xs text-primary hover:underline flex items-center gap-1">
              تعديل <ArrowUpRight size={11} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: Building2, label: 'اسم النادي', value: contract.gymName },
              { icon: Mail,      label: 'البريد الإلكتروني', value: contract.gymEmail },
              { icon: Phone,     label: 'رقم الجوال', value: contract.gymPhone },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-xl border border-border bg-muted/20 p-4">
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 mb-1.5">
                  <Icon size={12} />
                  {label}
                </p>
                <p className="text-sm font-medium text-foreground">{value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Limits & Usage ── */}
        <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
          <p className="text-sm font-semibold text-foreground">حدود الباقة الحالية</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'الأعضاء',  value: currentPlan.limits.members,  used: 12 },
              { label: 'الموظفون', value: currentPlan.limits.staff,    used: 5 },
              { label: 'الفروع',   value: currentPlan.limits.branches, used: 1 },
            ].map(({ label, value, used }) => {
              const max = value === 'unlimited' ? null : value as number;
              const pct = max ? Math.min(100, Math.round((used / max) * 100)) : 0;
              return (
                <div key={label} className="rounded-xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground mb-1">{label}</p>
                  <p className="text-lg font-bold text-foreground">
                    {used}
                    <span className="text-xs text-muted-foreground font-normal">
                      {max ? ` / ${max}` : ' / ∞'}
                    </span>
                  </p>
                  {max && (
                    <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn('h-full rounded-full transition-all', pct > 80 ? 'bg-destructive' : pct > 60 ? 'bg-warning' : 'bg-success')}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                  {!max && <p className="text-xs text-success mt-1">غير محدود ∞</p>}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Feature Matrix (collapsible) ── */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <button
            onClick={() => setShowFeatureMatrix((v) => !v)}
            className="w-full flex items-center justify-between p-5 hover:bg-muted/20 transition-colors text-right"
          >
            <span className="font-semibold text-foreground text-sm">مقارنة الباقات — جدول كامل</span>
            <ChevronDown
              size={16}
              className={cn('text-muted-foreground transition-transform', showFeatureMatrix && 'rotate-180')}
            />
          </button>
          <AnimatePresence>
            {showFeatureMatrix && (
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: 'auto' }}
                exit={{ height: 0 }}
                className="overflow-hidden"
              >
                <div className="border-t border-border overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/40">
                        <th className="text-right py-3 px-4 font-medium text-muted-foreground text-xs w-48">الميزة</th>
                        {PLAN_ORDER.map((pid) => (
                          <th
                            key={pid}
                            className={cn(
                              'py-3 px-3 text-center text-xs font-bold w-24',
                              SUBRIVE_PLANS[pid].accentClass,
                              contract.planId === pid && 'bg-primary/5'
                            )}
                          >
                            {SUBRIVE_PLANS[pid].icon} {SUBRIVE_PLANS[pid].name}
                            {contract.planId === pid && <span className="block text-[9px] text-primary">← باقتك</span>}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {FEATURE_MATRIX.map((row) => (
                        <tr key={row.label} className="hover:bg-muted/20">
                          <td className="py-2.5 px-4 text-xs text-foreground">{row.label}</td>
                          <td className={cn('py-2.5 px-3', contract.planId === 'basic' && 'bg-primary/5')}>
                            <FeatureRow label={row.label} val={row.basic} />
                          </td>
                          <td className={cn('py-2.5 px-3', contract.planId === 'pro' && 'bg-primary/5')}>
                            <FeatureRow label={row.label} val={row.pro} />
                          </td>
                          <td className={cn('py-2.5 px-3', contract.planId === 'elite' && 'bg-primary/5')}>
                            <FeatureRow label={row.label} val={row.elite} />
                          </td>
                          <td className={cn('py-2.5 px-3', contract.planId === 'enterprise' && 'bg-primary/5')}>
                            <FeatureRow label={row.label} val={row.enterprise} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Payment method placeholder ── */}
        <div className="rounded-2xl border border-dashed border-border bg-muted/10 p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="rounded-xl border border-border bg-card p-3">
              <CreditCard size={22} className="text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">طريقة الدفع</p>
              <p className="text-xs text-muted-foreground mt-0.5">مدى / Apple Pay / فيزا / ماستركارد</p>
            </div>
          </div>
          <button
            onClick={() => toast.info('ربط بوابة الدفع — قريباً')}
            className="rounded-xl border border-primary/30 px-4 py-2 text-sm text-primary hover:bg-primary/5 transition-colors"
          >
            + إضافة بطاقة
          </button>
        </div>
      </div>
    </>
  );
}
