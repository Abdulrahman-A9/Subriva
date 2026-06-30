'use client';

import React from 'react';
import Link from 'next/link';
import { Lock, ArrowUpRight, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePlanStore } from '@/stores/plan.store';
import type { PlanFeature } from '@/lib/plans';
import { SUBRIVE_PLANS, whichPlanUnlocks, FEATURE_LABELS } from '@/lib/plans';

interface FeatureGateProps {
  /** الخاصية المطلوبة */
  feature: PlanFeature;
  /** المحتوى الذي يُعرض إذا كانت الباقة تدعمه */
  children: React.ReactNode;
  /** نوع الشاشة المحجوبة */
  lockType?: 'page' | 'card' | 'inline';
  /** عنوان مخصص لشاشة القفل */
  title?: string;
  /** وصف مخصص */
  description?: string;
  className?: string;
}

/**
 * يعرض المحتوى إذا كانت الباقة الحالية تدعم الخاصية،
 * وإلا يعرض شاشة مغلقة مع دعوة للترقية.
 */
export default function FeatureGate({
  feature,
  children,
  lockType = 'page',
  title,
  description,
  className,
}: FeatureGateProps) {
  const hasFeature = usePlanStore((s) => s.hasFeature);

  if (hasFeature(feature)) {
    return <>{children}</>;
  }

  const requiredPlanId = whichPlanUnlocks(feature);
  const requiredPlan   = SUBRIVE_PLANS[requiredPlanId];
  const featureLabel   = FEATURE_LABELS[feature];

  const defaultTitle       = `${featureLabel} — غير متاح في باقتك الحالية`;
  const defaultDescription = `لاستخدام "${featureLabel}" عليك الترقية إلى باقة ${requiredPlan.name} أو أعلى`;

  if (lockType === 'inline') {
    return (
      <span className={cn('inline-flex items-center gap-1 text-muted-foreground cursor-not-allowed', className)}>
        <Lock size={12} />
        <span className="text-xs">{featureLabel}</span>
      </span>
    );
  }

  if (lockType === 'card') {
    return (
      <div
        className={cn(
          'relative rounded-xl border border-dashed border-border bg-muted/20 overflow-hidden',
          className
        )}
      >
        {/* Blurred placeholder */}
        <div className="select-none pointer-events-none blur-sm opacity-30 p-6">
          <div className="h-4 w-32 bg-muted rounded mb-3" />
          <div className="h-3 w-48 bg-muted rounded mb-2" />
          <div className="h-3 w-40 bg-muted rounded" />
        </div>
        {/* Lock overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/80 backdrop-blur-[2px] p-4 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Lock size={18} className="text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{title ?? featureLabel}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              باقة {requiredPlan.name} {requiredPlan.icon}
            </p>
          </div>
          <Link
            href="/settings/subscription"
            className="flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Zap size={11} />
            ترقية الباقة
          </Link>
        </div>
      </div>
    );
  }

  // lockType === 'page' (default)
  return (
    <div className={cn('flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center px-4', className)}>
      {/* Icon with glow */}
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-border bg-card shadow-lg">
          <Lock size={32} className="text-muted-foreground" />
        </div>
      </div>

      {/* Plan badge */}
      <div
        className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold"
        style={{ borderColor: requiredPlan.color, color: requiredPlan.color }}
      >
        <span>{requiredPlan.icon}</span>
        باقة {requiredPlan.name}
      </div>

      {/* Text */}
      <div className="max-w-sm space-y-2">
        <h2 className="text-xl font-bold text-foreground">{title ?? defaultTitle}</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {description ?? defaultDescription}
        </p>
      </div>

      {/* Highlights of required plan */}
      <div className="w-full max-w-xs rounded-xl border border-border bg-card p-4 text-right space-y-2">
        <p className="text-xs font-semibold text-muted-foreground mb-3">ما تحصل عليه في باقة {requiredPlan.name}:</p>
        {requiredPlan.highlights.slice(0, 4).map((h) => (
          <div key={h} className="flex items-center gap-2 text-sm text-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
            {h}
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="flex gap-3">
        <Link
          href="/settings/subscription"
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
        >
          <Zap size={14} className="fill-primary-foreground" />
          ترقية إلى {requiredPlan.name} — {requiredPlan.priceMonthly > 0 ? `${requiredPlan.priceMonthly} ر.س/شهر` : 'اتصل بنا'}
        </Link>
        <Link
          href="/settings/subscription"
          className="flex items-center gap-1 rounded-xl border border-border px-4 py-3 text-sm text-muted-foreground hover:bg-muted transition-colors"
        >
          مقارنة الباقات
          <ArrowUpRight size={14} />
        </Link>
      </div>
    </div>
  );
}
