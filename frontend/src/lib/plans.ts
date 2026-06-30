// ─────────────────────────────────────────────────────────────────────────────
// SubRive.Gym — SaaS Plan System (مثل سلة وزد)
// ─────────────────────────────────────────────────────────────────────────────

export type PlanId = 'basic' | 'pro' | 'elite' | 'enterprise';

/** كل خاصية في النظام مرتبطة بباقة معينة */
export type PlanFeature =
  | 'dashboard'
  | 'members'
  | 'billing'
  | 'subscriptions'
  | 'reports_basic'
  | 'attendance'
  | 'reports_export'
  | 'staff_portal'
  | 'announcements'
  | 'member_portal'
  | 'sessions'
  | 'whatsapp_notifications'
  | 'api_access'
  | 'custom_domain'
  | 'custom_features';

export interface PlanLimit {
  members: number | 'unlimited';
  staff: number | 'unlimited';
  branches: number | 'unlimited';
}

export interface SubrivePlan {
  id: PlanId;
  name: string;
  nameEn: string;
  badge?: string;
  priceMonthly: number;
  priceYearly: number;
  priceLabel: string;
  description: string;
  color: string;
  accentClass: string;
  borderClass: string;
  bgClass: string;
  icon: string;
  popular?: boolean;
  features: PlanFeature[];
  limits: PlanLimit;
  highlights: string[];
}

export const SUBRIVE_PLANS: Record<PlanId, SubrivePlan> = {
  basic: {
    id: 'basic',
    name: 'أساسي',
    nameEn: 'Basic',
    priceMonthly: 149,
    priceYearly: 1490,
    priceLabel: '149 ر.س',
    description: 'ابدأ رحلتك الرقمية — مثالي للنادي الجديد',
    color: '#6b7280',
    accentClass: 'text-muted-foreground',
    borderClass: 'border-border',
    bgClass: 'bg-muted/40',
    icon: '🌱',
    features: ['dashboard', 'members', 'billing', 'subscriptions', 'reports_basic'],
    limits: { members: 100, staff: 1, branches: 1 },
    highlights: [
      'حتى 100 عضو',
      'حساب موظف واحد',
      'فواتير واشتراكات',
      'تقارير أساسية (عرض فقط)',
      'فرع واحد',
      'دعم عبر البريد',
    ],
  },

  pro: {
    id: 'pro',
    name: 'احترافي',
    nameEn: 'Pro',
    badge: 'الأكثر طلباً',
    popular: true,
    priceMonthly: 349,
    priceYearly: 3490,
    priceLabel: '349 ر.س',
    description: 'للأندية المتوسطة — نمو حقيقي وتحكم كامل',
    color: 'hsl(var(--primary))',
    accentClass: 'text-primary',
    borderClass: 'border-primary',
    bgClass: 'bg-primary/5',
    icon: '⚡',
    features: [
      'dashboard', 'members', 'billing', 'subscriptions', 'reports_basic',
      'attendance', 'reports_export', 'staff_portal', 'announcements', 'member_portal',
    ],
    limits: { members: 500, staff: 5, branches: 3 },
    highlights: [
      'حتى 500 عضو',
      'حتى 5 موظفين',
      'تتبع الحضور بـ QR',
      'تقارير متقدمة + تصدير Excel/PDF',
      'بوابة الأعضاء (self-service)',
      'إعلانات وتواصل',
      '3 فروع',
    ],
  },

  elite: {
    id: 'elite',
    name: 'النخبة',
    nameEn: 'Elite',
    badge: 'الأقوى',
    priceMonthly: 699,
    priceYearly: 6990,
    priceLabel: '699 ر.س',
    description: 'للأندية الكبيرة التي تريد كل شيء',
    color: '#f59e0b',
    accentClass: 'text-amber-500',
    borderClass: 'border-amber-400',
    bgClass: 'bg-amber-500/5',
    icon: '👑',
    features: [
      'dashboard', 'members', 'billing', 'subscriptions', 'reports_basic',
      'attendance', 'reports_export', 'staff_portal', 'announcements', 'member_portal',
      'sessions', 'whatsapp_notifications', 'api_access', 'custom_domain',
    ],
    limits: { members: 'unlimited', staff: 'unlimited', branches: 'unlimited' },
    highlights: [
      'أعضاء وموظفون وفروع غير محدودة',
      'حجز الحصص والجلسات',
      'واتساب / SMS تلقائي',
      'دومين خاص بنظامك',
      'وصول API كامل',
      'دعم أولوية 24/7',
    ],
  },

  enterprise: {
    id: 'enterprise',
    name: 'مخصص',
    nameEn: 'Enterprise',
    badge: 'تخصيص كامل',
    priceMonthly: 0,
    priceYearly: 0,
    priceLabel: 'اتفاقية خاصة',
    description: 'نظام مبني 100% على احتياجاتك — الأسعار بالآلاف',
    color: '#a855f7',
    accentClass: 'text-purple-500',
    borderClass: 'border-purple-400',
    bgClass: 'bg-purple-500/5',
    icon: '🏛️',
    features: [
      'dashboard', 'members', 'billing', 'subscriptions', 'reports_basic',
      'attendance', 'reports_export', 'staff_portal', 'announcements', 'member_portal',
      'sessions', 'whatsapp_notifications', 'api_access', 'custom_domain', 'custom_features',
    ],
    limits: { members: 'unlimited', staff: 'unlimited', branches: 'unlimited' },
    highlights: [
      'كل مميزات النخبة',
      'خصائص مخصصة 100% بطلبك',
      'مدير حساب مخصص',
      'SLA مضمون',
      'White-label كامل',
      'تدريب وإعداد الفريق',
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ['basic', 'pro', 'elite', 'enterprise'];

export function getPlanRank(planId: PlanId): number {
  return PLAN_ORDER.indexOf(planId);
}

export function planHasFeature(planId: PlanId, feature: PlanFeature): boolean {
  return SUBRIVE_PLANS[planId].features.includes(feature);
}

/** أي باقة تُفعِّل هذه الخاصية أول مرة */
export function whichPlanUnlocks(feature: PlanFeature): PlanId {
  for (const planId of PLAN_ORDER) {
    if (planHasFeature(planId, feature)) return planId;
  }
  return 'enterprise';
}

export const FEATURE_LABELS: Record<PlanFeature, string> = {
  dashboard: 'لوحة التحكم',
  members: 'إدارة الأعضاء',
  billing: 'الفواتير والمدفوعات',
  subscriptions: 'اشتراكات الأعضاء',
  reports_basic: 'التقارير',
  attendance: 'تتبع الحضور',
  reports_export: 'تصدير التقارير',
  staff_portal: 'إدارة الموظفين',
  announcements: 'الإعلانات',
  member_portal: 'بوابة الأعضاء',
  sessions: 'الجلسات والحصص',
  whatsapp_notifications: 'واتساب / SMS تلقائي',
  api_access: 'وصول API',
  custom_domain: 'دومين خاص',
  custom_features: 'خصائص مخصصة',
};

/** جدول مقارنة الميزات عبر الباقات */
export const FEATURE_MATRIX: { label: string; basic: boolean | string; pro: boolean | string; elite: boolean | string; enterprise: boolean | string }[] = [
  { label: 'الأعضاء',              basic: '100 عضو',        pro: '500 عضو',         elite: 'غير محدود',    enterprise: 'غير محدود' },
  { label: 'الموظفون',             basic: '1 موظف',         pro: '5 موظفين',        elite: 'غير محدود',    enterprise: 'غير محدود' },
  { label: 'الفروع',               basic: '1 فرع',          pro: '3 فروع',          elite: 'غير محدود',    enterprise: 'غير محدود' },
  { label: 'الفواتير والاشتراكات', basic: true,             pro: true,              elite: true,           enterprise: true },
  { label: 'تتبع الحضور',          basic: false,            pro: true,              elite: true,           enterprise: true },
  { label: 'تقارير متقدمة + تصدير',basic: false,            pro: true,              elite: true,           enterprise: true },
  { label: 'إدارة الموظفين',       basic: false,            pro: true,              elite: true,           enterprise: true },
  { label: 'الإعلانات',            basic: false,            pro: true,              elite: true,           enterprise: true },
  { label: 'بوابة الأعضاء',        basic: false,            pro: true,              elite: true,           enterprise: true },
  { label: 'حجز الجلسات',          basic: false,            pro: false,             elite: true,           enterprise: true },
  { label: 'واتساب / SMS تلقائي',  basic: false,            pro: false,             elite: true,           enterprise: true },
  { label: 'دومين خاص',            basic: false,            pro: false,             elite: true,           enterprise: true },
  { label: 'وصول API',             basic: false,            pro: false,             elite: true,           enterprise: true },
  { label: 'خصائص مخصصة كاملة',    basic: false,            pro: false,             elite: false,          enterprise: true },
  { label: 'مدير حساب مخصص',      basic: false,            pro: false,             elite: false,          enterprise: true },
  { label: 'SLA مضمون',            basic: false,            pro: false,             elite: false,          enterprise: true },
];
