'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Zap,
  CheckCircle2,
  X,
  CreditCard,
  Shield,
  Star,
  Clock,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { MOCK_SAAS_PLANS, MOCK_CURRENT_SUBSCRIPTION } from '@/lib/mock-data';

const PLAN_STYLES: Record<string, { gradient: string; badge: string; cta: string; icon: string }> = {
  sp1: {
    gradient: 'from-gray-100 to-gray-50 dark:from-gray-800/60 dark:to-gray-900/40',
    badge:    '',
    cta:      'bg-muted text-foreground hover:bg-muted/80 border border-border',
    icon:     '🏷️',
  },
  sp2: {
    gradient: 'from-primary/10 to-primary/5 dark:from-primary/20 dark:to-primary/5',
    badge:    'الأكثر شيوعاً',
    cta:      'bg-primary text-primary-foreground hover:bg-primary/90',
    icon:     '⚡',
  },
  sp3: {
    gradient: 'from-amber-50 to-orange-50/50 dark:from-amber-900/20 dark:to-orange-900/10',
    badge:    'للشركات',
    cta:      'bg-amber-500 text-white hover:bg-amber-600',
    icon:     '🏆',
  },
};

const FEATURE_MATRIX = [
  { label: 'إدارة الأعضاء',        sp1: '100 عضو',   sp2: '500 عضو',     sp3: 'غير محدود'  },
  { label: 'الموظفون',             sp1: '3 موظفين', sp2: '10 موظفين',   sp3: 'غير محدود'  },
  { label: 'التخزين',              sp1: '5 GB',      sp2: '20 GB',        sp3: '100 GB'     },
  { label: 'تسجيل الحضور',        sp1: true,        sp2: true,           sp3: true         },
  { label: 'الفواتير',             sp1: true,        sp2: true,           sp3: true         },
  { label: 'التقارير المتقدمة',   sp1: false,       sp2: true,           sp3: true         },
  { label: 'رفع الملفات',          sp1: false,       sp2: true,           sp3: true         },
  { label: 'تطبيق الجوال',        sp1: false,       sp2: true,           sp3: true         },
  { label: 'دعم أولوية',           sp1: false,       sp2: true,           sp3: true         },
  { label: 'دومين مخصص',          sp1: false,       sp2: false,          sp3: true         },
  { label: 'علامة تجارية خاصة',   sp1: false,       sp2: false,          sp3: true         },
  { label: 'فروع متعددة',          sp1: false,       sp2: false,          sp3: true         },
  { label: 'مدير حساب مخصص',     sp1: false,       sp2: false,          sp3: true         },
  { label: 'SLA 99.9%',           sp1: false,       sp2: false,          sp3: true         },
];

function FeatureValue({ val }: { val: boolean | string }) {
  if (typeof val === 'string') return <span className="text-xs font-medium text-foreground">{val}</span>;
  return val
    ? <CheckCircle2 size={14} className="text-success mx-auto" />
    : <X size={12} className="text-muted-foreground/40 mx-auto" />;
}

export default function UpgradePage() {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [confirmPlan, setConfirmPlan] = useState<null | typeof MOCK_SAAS_PLANS[0]>(null);
  const currentSub = MOCK_CURRENT_SUBSCRIPTION;

  const getPrice = (plan: typeof MOCK_SAAS_PLANS[0]) =>
    billing === 'monthly' ? plan.price_monthly : Math.round(plan.price_yearly / 12);

  const handleUpgrade = () => {
    setConfirmPlan(null);
    toast.success(`تم اختيار باقة ${confirmPlan?.name}`, {
      description: 'في وضع العرض التجريبي — سيتم التواصل معك لإتمام الترقية.',
    });
  };

  const trialDaysLeft = currentSub.trial_end
    ? Math.max(0, Math.ceil((new Date(currentSub.trial_end).getTime() - Date.now()) / 86400000))
    : null;

  return (
    <div className="space-y-8 max-w-5xl animate-fade-in">
      {/* Back */}
      <Link href="/settings" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowRight size={14} />
        العودة إلى الإعدادات
      </Link>

      {/* Hero */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-2">
          <Zap size={13} className="fill-primary" />
          ترقية الباقة
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-foreground">اختر الباقة المناسبة لناديك</h1>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          ترقية مرنة في أي وقت. لا رسوم إضافية. جميع الباقات تشمل دعماً فنياً متكاملاً.
        </p>
      </div>

      {/* Trial banner */}
      {trialDaysLeft !== null && (
        <div className="rounded-xl border border-warning/30 bg-warning/10 p-4 flex items-start gap-3">
          <Clock size={16} className="text-warning mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-warning">أنت في فترة التجربة المجانية</p>
            <p className="text-sm text-muted-foreground">
              تبقى <span className="font-bold text-foreground">{trialDaysLeft} يوم</span> على انتهاء تجربتك لباقة {currentSub.plan.name}. قم بالترقية الآن لتجنب انقطاع الخدمة.
            </p>
          </div>
        </div>
      )}

      {/* Billing toggle */}
      <div className="flex justify-center">
        <div className="inline-flex rounded-xl border border-border bg-muted/50 p-1 gap-1">
          {(['monthly', 'yearly'] as const).map(b => (
            <button
              key={b}
              onClick={() => setBilling(b)}
              className={cn(
                'rounded-lg px-5 py-2 text-sm font-medium transition-all',
                billing === b
                  ? 'bg-card shadow text-foreground border border-border'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {b === 'monthly' ? 'شهري' : (
                <span className="flex items-center gap-1.5">
                  سنوي
                  <span className="rounded-full bg-success/15 text-success text-xs px-1.5 py-0.5 font-semibold">وفّر 17%</span>
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {MOCK_SAAS_PLANS.map((plan, i) => {
          const style = PLAN_STYLES[plan.id] ?? PLAN_STYLES.sp1;
          const isCurrent = currentSub.plan.id === plan.id;
          const price = getPrice(plan);

          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              className={cn(
                'relative rounded-2xl border p-6 flex flex-col gap-5 bg-gradient-to-b',
                style.gradient,
                isCurrent ? 'border-primary shadow-lg ring-2 ring-primary/20' :
                plan.id === 'sp2' ? 'border-primary/40' : 'border-border',
              )}
            >
              {style.badge && (
                <div className="absolute -top-3 right-1/2 translate-x-1/2">
                  <span className={cn(
                    'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold shadow',
                    plan.id === 'sp2' ? 'bg-primary text-white' : 'bg-amber-500 text-white',
                  )}>
                    <Star size={10} className="fill-white" />
                    {style.badge}
                  </span>
                </div>
              )}

              {isCurrent && (
                <div className="absolute -top-3 left-4">
                  <span className="inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-0.5 text-xs font-bold text-white shadow">
                    <CheckCircle2 size={10} className="fill-white stroke-success" />
                    الحالية
                  </span>
                </div>
              )}

              <div>
                <div className="text-2xl mb-1">{style.icon}</div>
                <h3 className="text-lg font-black text-foreground">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="text-3xl font-black text-foreground">{price}</span>
                  <span className="text-sm text-muted-foreground">ر.س / شهر</span>
                </div>
                {billing === 'yearly' && (
                  <p className="text-xs text-muted-foreground mt-0.5">يُدفع {plan.price_yearly} ر.س سنوياً</p>
                )}
              </div>

              <ul className="flex-1 space-y-2">
                {plan.features.map((f, fi) => (
                  <li key={fi} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 size={13} className="text-success mt-0.5 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => {
                  if (isCurrent) { toast.info('أنت على هذه الباقة بالفعل'); return; }
                  setConfirmPlan(plan);
                }}
                className={cn(
                  'w-full rounded-xl py-2.5 text-sm font-semibold transition-all flex items-center justify-center gap-2',
                  isCurrent ? 'bg-muted text-muted-foreground cursor-default' : style.cta,
                )}
              >
                {isCurrent ? 'باقتك الحالية' : (
                  <>
                    <Zap size={13} />
                    ترقية إلى {plan.name}
                  </>
                )}
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Feature comparison table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="text-base font-bold text-foreground">مقارنة الباقات</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="text-right py-3 px-5 font-medium text-muted-foreground">الميزة</th>
                {MOCK_SAAS_PLANS.map(p => (
                  <th key={p.id} className={cn(
                    'text-center py-3 px-4 font-semibold min-w-[100px]',
                    currentSub.plan.id === p.id ? 'text-primary' : 'text-foreground',
                  )}>{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {FEATURE_MATRIX.map((row, i) => (
                <tr key={i} className={cn('hover:bg-muted/20 transition-colors', i % 2 === 0 ? '' : 'bg-muted/10')}>
                  <td className="py-2.5 px-5 text-foreground">{row.label}</td>
                  <td className="py-2.5 px-4 text-center"><FeatureValue val={row.sp1} /></td>
                  <td className={cn('py-2.5 px-4 text-center', 'bg-primary/5')}><FeatureValue val={row.sp2} /></td>
                  <td className="py-2.5 px-4 text-center"><FeatureValue val={row.sp3} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trust badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
        {[
          { icon: Shield, label: 'بيانات آمنة', sub: 'تشفير SSL 256-bit' },
          { icon: Clock,  label: '99.9% تشغيل', sub: 'SLA مضمون' },
          { icon: CreditCard, label: 'إلغاء مجاني', sub: 'في أي وقت' },
          { icon: Star,   label: 'دعم 24/7',    sub: 'فريق محترف' },
        ].map((b, i) => (
          <div key={i} className="rounded-xl border border-border bg-muted/30 p-4 space-y-1">
            <b.icon size={18} className="mx-auto text-primary" />
            <p className="text-xs font-semibold text-foreground">{b.label}</p>
            <p className="text-xs text-muted-foreground">{b.sub}</p>
          </div>
        ))}
      </div>

      {/* Confirm modal */}
      <AnimatePresence>
        {confirmPlan && (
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
                  <Zap size={15} className="text-primary" />
                  تأكيد الترقية
                </h3>
                <button onClick={() => setConfirmPlan(null)} className="text-muted-foreground hover:text-foreground">
                  <X size={16}/>
                </button>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-sm text-muted-foreground">
                  ستنتقل من باقة <strong className="text-foreground">{currentSub.plan.name}</strong> إلى باقة{' '}
                  <strong className="text-foreground">{confirmPlan.name}</strong>.
                </p>
                <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">المبلغ {billing === 'monthly' ? 'الشهري' : 'السنوي'}</span>
                    <span className="font-bold text-foreground">
                      {billing === 'monthly' ? confirmPlan.price_monthly : confirmPlan.price_yearly} ر.س
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">دورة الفوترة</span>
                    <span className="text-foreground">{billing === 'monthly' ? 'شهرية' : 'سنوية'}</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  يمكنك الإلغاء في أي وقت. لن يتم احتساب أي رسوم الآن في وضع العرض التجريبي.
                </p>
              </div>
              <div className="flex gap-3 justify-end px-6 pb-5">
                <button
                  onClick={() => setConfirmPlan(null)}
                  className="rounded-lg border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleUpgrade}
                  className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  <ChevronRight size={14} />
                  تأكيد الترقية
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
