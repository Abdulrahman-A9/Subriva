// ─────────────────────────────────────────────────────────────────────────────
// Mock data for Guest / Demo mode
// ─────────────────────────────────────────────────────────────────────────────
import type { Member, Invoice, AttendanceRecord, Membership, GymMembershipPlan, BillingSummary, TrainingSession, TrainerMemberAssignment, Announcement } from '@atlascore/shared';

// ── Members ───────────────────────────────────────────────────────────────────
export const MOCK_MEMBERS: Member[] = [
  { id: 'm1', first_name: 'محمد', last_name: 'العتيبي', full_name: 'محمد العتيبي', email: 'mohammed@demo.com', phone: '+966501234567', gender: 'M', member_number: 'GYM-0001', status: 'ACTIVE', created_at: '2025-01-15T08:00:00Z', active_membership: { id: 'ms1', plan: 'باقة شهرية', end_date: '2026-04-15', days_remaining: 44, status: 'ACTIVE' } },
  { id: 'm2', first_name: 'سارة', last_name: 'الغامدي', full_name: 'سارة الغامدي', email: 'sara@demo.com', phone: '+966509876543', gender: 'F', member_number: 'GYM-0002', status: 'ACTIVE', created_at: '2025-02-01T09:00:00Z', active_membership: { id: 'ms2', plan: 'باقة سنوية VIP', end_date: '2026-12-01', days_remaining: 274, status: 'ACTIVE' } },
  { id: 'm3', first_name: 'فيصل', last_name: 'الشمري', full_name: 'فيصل الشمري', email: 'faisal@demo.com', phone: '+966555001122', gender: 'M', member_number: 'GYM-0003', status: 'FROZEN', created_at: '2025-03-10T10:00:00Z', active_membership: { id: 'ms3', plan: 'باقة ثلاثة أشهر', end_date: '2026-05-10', days_remaining: 69, status: 'FROZEN' } },
  { id: 'm4', first_name: 'نورة', last_name: 'القحطاني', full_name: 'نورة القحطاني', email: 'noura@demo.com', phone: '+966522334455', gender: 'F', member_number: 'GYM-0004', status: 'ACTIVE', created_at: '2025-04-05T07:30:00Z', active_membership: { id: 'ms4', plan: 'باقة شهرية', end_date: '2026-03-15', days_remaining: 13, status: 'ACTIVE' } },
  { id: 'm5', first_name: 'عبدالله', last_name: 'الزهراني', full_name: 'عبدالله الزهراني', email: 'abdullah@demo.com', phone: '+966566778899', gender: 'M', member_number: 'GYM-0005', status: 'EXPIRED', created_at: '2024-11-20T08:00:00Z', active_membership: null },
  { id: 'm6', first_name: 'ريم',     last_name: 'الحربي',  full_name: 'ريم الحربي',     email: 'reem@demo.com',     phone: '+966533221100', gender: 'F', member_number: 'GYM-0006', status: 'ACTIVE', created_at: '2025-05-12T11:00:00Z', active_membership: { id: 'ms6', plan: 'باقة سنوية', end_date: '2026-05-12', days_remaining: 71, status: 'ACTIVE' } },
  { id: 'm7', first_name: 'خالد',    last_name: 'المطيري', full_name: 'خالد المطيري',   email: 'khaled@demo.com',   phone: '+966544112233', gender: 'M', member_number: 'GYM-0007', status: 'ACTIVE', created_at: '2025-06-01T08:00:00Z', active_membership: { id: 'ms7', plan: 'باقة شهرية',  end_date: '2026-04-01', days_remaining: 30, status: 'ACTIVE' } },
  { id: 'm8', first_name: 'هنوف',    last_name: 'العنزي',  full_name: 'هنوف العنزي',    email: 'hanouf@demo.com',   phone: '+966577445566', gender: 'F', member_number: 'GYM-0008', status: 'INACTIVE',created_at: '2024-09-10T09:00:00Z', active_membership: null },
  { id: 'm9', first_name: 'طارق',    last_name: 'الرشيد',  full_name: 'طارق الرشيد',    email: 'tarek@demo.com',    phone: '+966588990011', gender: 'M', member_number: 'GYM-0009', status: 'ACTIVE', created_at: '2025-07-20T08:30:00Z', active_membership: { id: 'ms9', plan: 'باقة سنوية VIP', end_date: '2026-07-20', days_remaining: 140, status: 'ACTIVE' } },
  { id: 'm10',first_name: 'منال',    last_name: 'السبيعي', full_name: 'منال السبيعي',   email: 'manal@demo.com',    phone: '+966511223344', gender: 'F', member_number: 'GYM-0010', status: 'ACTIVE', created_at: '2025-08-01T10:00:00Z', active_membership: { id: 'ms10', plan: 'باقة ثلاثة أشهر', end_date: '2026-06-01', days_remaining: 91, status: 'ACTIVE' } },
  { id: 'm11',first_name: 'بدر',     last_name: 'الدوسري', full_name: 'بدر الدوسري',    email: 'badr@demo.com',     phone: '+966599887766', gender: 'M', member_number: 'GYM-0011', status: 'ACTIVE', created_at: '2025-09-15T07:00:00Z', active_membership: { id: 'ms11', plan: 'باقة شهرية', end_date: '2026-03-20', days_remaining: 18, status: 'ACTIVE' } },
  { id: 'm12',first_name: 'ليلى',    last_name: 'الجهني',  full_name: 'ليلى الجهني',    email: 'leila@demo.com',    phone: '+966522445566', gender: 'F', member_number: 'GYM-0012', status: 'FROZEN', created_at: '2025-10-01T09:30:00Z', active_membership: { id: 'ms12', plan: 'باقة سنوية', end_date: '2026-10-01', days_remaining: 213, status: 'FROZEN' } },
];

// ── Billing summary ───────────────────────────────────────────────────────────
export const MOCK_BILLING_SUMMARY: BillingSummary = {
  total_revenue_this_month: 18450,
  pending_invoices_count: 7,
  pending_invoices_amount: 5200,
  overdue_count: 2,
  total_paid_all_time: 147800,
};

// ── Invoices ──────────────────────────────────────────────────────────────────
export const MOCK_INVOICES: Invoice[] = [
  { id: 'inv1',  member: 'm1',  member_name: 'محمد العتيبي',  invoice_number: 'INV-2026-001', subtotal: 300,  discount: 0,   tax_rate: 15, tax_amount: 45,  total: 345,  amount_paid: 345,  balance_due: 0,   currency: 'SAR', status: 'PAID',    due_date: '2026-02-15', paid_at: '2026-02-14', payments: [], created_at: '2026-02-01T10:00:00Z' },
  { id: 'inv2',  member: 'm2',  member_name: 'سارة الغامدي',   invoice_number: 'INV-2026-002', subtotal: 1200, discount: 100, tax_rate: 15, tax_amount: 165, total: 1265, amount_paid: 1265, balance_due: 0,   currency: 'SAR', status: 'PAID',    due_date: '2026-01-20', paid_at: '2026-01-19', payments: [], created_at: '2026-01-06T09:00:00Z' },
  { id: 'inv3',  member: 'm4',  member_name: 'نورة القحطاني',  invoice_number: 'INV-2026-003', subtotal: 300,  discount: 0,   tax_rate: 15, tax_amount: 45,  total: 345,  amount_paid: 0,    balance_due: 345, currency: 'SAR', status: 'OVERDUE', due_date: '2026-02-01', paid_at: null,        payments: [], created_at: '2026-01-17T11:00:00Z' },
  { id: 'inv4',  member: 'm7',  member_name: 'خالد المطيري',   invoice_number: 'INV-2026-004', subtotal: 300,  discount: 0,   tax_rate: 15, tax_amount: 45,  total: 345,  amount_paid: 0,    balance_due: 345, currency: 'SAR', status: 'PENDING', due_date: '2026-03-20', paid_at: null,        payments: [], created_at: '2026-03-01T08:00:00Z' },
  { id: 'inv5',  member: 'm9',  member_name: 'طارق الرشيد',    invoice_number: 'INV-2026-005', subtotal: 1200, discount: 0,   tax_rate: 15, tax_amount: 180, total: 1380, amount_paid: 1380, balance_due: 0,   currency: 'SAR', status: 'PAID',    due_date: '2026-01-15', paid_at: '2026-01-14', payments: [], created_at: '2026-01-01T07:00:00Z' },
  { id: 'inv6',  member: 'm10', member_name: 'منال السبيعي',   invoice_number: 'INV-2026-006', subtotal: 750,  discount: 50,  tax_rate: 15, tax_amount: 105, total: 805,  amount_paid: 400,  balance_due: 405, currency: 'SAR', status: 'PARTIAL', due_date: '2026-03-10', paid_at: null,        payments: [], created_at: '2026-02-20T10:00:00Z' },
  { id: 'inv7',  member: 'm11', member_name: 'بدر الدوسري',    invoice_number: 'INV-2026-007', subtotal: 300,  discount: 0,   tax_rate: 15, tax_amount: 45,  total: 345,  amount_paid: 0,    balance_due: 345, currency: 'SAR', status: 'PENDING', due_date: '2026-03-25', paid_at: null,        payments: [], created_at: '2026-03-01T09:00:00Z' },
  { id: 'inv8',  member: 'm6',  member_name: 'ريم الحربي',     invoice_number: 'INV-2026-008', subtotal: 1200, discount: 0,   tax_rate: 15, tax_amount: 180, total: 1380, amount_paid: 1380, balance_due: 0,   currency: 'SAR', status: 'PAID',    due_date: '2026-02-10', paid_at: '2026-02-09', payments: [], created_at: '2026-01-27T08:30:00Z' },
  { id: 'inv9',  member: 'm3',  member_name: 'فيصل الشمري',    invoice_number: 'INV-2025-040', subtotal: 750,  discount: 0,   tax_rate: 15, tax_amount: 112.5,total: 862.5,amount_paid: 862.5,balance_due: 0,  currency: 'SAR', status: 'PAID',    due_date: '2025-12-10', paid_at: '2025-12-09', payments: [], created_at: '2025-11-26T10:00:00Z' },
  { id: 'inv10', member: 'm5',  member_name: 'عبدالله الزهراني',invoice_number: 'INV-2025-038', subtotal: 300,  discount: 0,   tax_rate: 15, tax_amount: 45,  total: 345,  amount_paid: 0,    balance_due: 345, currency: 'SAR', status: 'OVERDUE', due_date: '2025-11-20', paid_at: null,        payments: [], created_at: '2025-11-06T09:00:00Z' },
];

// ── Attendance ────────────────────────────────────────────────────────────────
const today = new Date().toISOString().slice(0, 10);
function att(id: string, memberId: string, name: string, inHour: number, outHour: number | null): AttendanceRecord {
  const inTime  = new Date(`${today}T${String(inHour).padStart(2,'0')}:${Math.floor(Math.random()*60).toString().padStart(2,'0')}:00Z`).toISOString();
  const outTime = outHour ? new Date(`${today}T${String(outHour).padStart(2,'0')}:${Math.floor(Math.random()*60).toString().padStart(2,'0')}:00Z`).toISOString() : undefined;
  return { id, member: memberId, member_name: name, check_in_at: inTime, check_out_at: outTime ?? null, method: 'QR_CODE', duration_minutes: outHour ? (outHour - inHour) * 60 : null };
}

export const MOCK_ATTENDANCE: AttendanceRecord[] = [
  att('a1', 'm1',  'محمد العتيبي',   6,  7),
  att('a2', 'm2',  'سارة الغامدي',   7,  8),
  att('a3', 'm9',  'طارق الرشيد',    7,  9),
  att('a4', 'm6',  'ريم الحربي',     8, 10),
  att('a5', 'm10', 'منال السبيعي',   8,  9),
  att('a6', 'm7',  'خالد المطيري',   9, null),
  att('a7', 'm11', 'بدر الدوسري',    9, null),
  att('a8', 'm4',  'نورة القحطاني', 10, null),
];

// ── Membership plans (gym plans) ──────────────────────────────────────────────
export const MOCK_GYM_PLANS: GymMembershipPlan[] = [
  { id: 'gp1', name: 'باقة شهرية',          category: 'STANDARD', price: 300,  currency: 'SAR', duration_value: 1,  duration_unit: 'MONTHS', duration_display: 'شهر واحد',          freeze_allowed_days: 7,  is_active: true, is_visible: true,  description: 'الدخول غير المحدود لمدة شهر' },
  { id: 'gp2', name: 'باقة ثلاثة أشهر',     category: 'STANDARD', price: 750,  currency: 'SAR', duration_value: 3,  duration_unit: 'MONTHS', duration_display: '3 أشهر',             freeze_allowed_days: 14, is_active: true, is_visible: true,  description: 'وفر 150 ريال مقارنة بالشهري' },
  { id: 'gp3', name: 'باقة سنوية',           category: 'PREMIUM',  price: 1200, currency: 'SAR', duration_value: 12, duration_unit: 'MONTHS', duration_display: 'سنة كاملة',          freeze_allowed_days: 30, is_active: true, is_visible: true,  description: 'أفضل قيمة — وفر 1400 ريال' },
  { id: 'gp4', name: 'باقة سنوية VIP',       category: 'VIP',      price: 1800, currency: 'SAR', duration_value: 12, duration_unit: 'MONTHS', duration_display: 'سنة كاملة',          freeze_allowed_days: 60, is_active: true, is_visible: true,  description: 'كل المميزات + دروس خاصة + مغذيات' },
  { id: 'gp5', name: 'باقة تجريبية',         category: 'TRIAL',    price: 50,   currency: 'SAR', duration_value: 7,  duration_unit: 'DAYS',   duration_display: '7 أيام',             freeze_allowed_days: 0,  is_active: true, is_visible: true,  description: 'جرب النادي لمدة أسبوع' },
];

// ── Memberships — comprehensive list (active, expiring soon, expired, frozen) ─
// "days_remaining" relative to mock current date 2026-03-02
export const MOCK_MEMBERSHIPS: Membership[] = [
  // ── نشطة ──────────────────────────────────────────────────────────────────
  { id: 'ms1',  member: 'm1',  member_name: 'محمد العتيبي',      plan: 'gp1', plan_name: 'باقة شهرية',       start_date: '2026-03-01', end_date: '2026-04-01', status: 'ACTIVE',   price_paid: 300,  discount: 0,   currency: 'SAR', days_remaining: 30,  created_at: '2026-03-01T08:00:00Z' },
  { id: 'ms2',  member: 'm2',  member_name: 'سارة الغامدي',       plan: 'gp4', plan_name: 'باقة سنوية VIP',   start_date: '2025-10-01', end_date: '2026-10-01', status: 'ACTIVE',   price_paid: 1800, discount: 0,   currency: 'SAR', days_remaining: 213, created_at: '2025-10-01T09:00:00Z' },
  { id: 'ms6',  member: 'm6',  member_name: 'ريم الحربي',         plan: 'gp3', plan_name: 'باقة سنوية',       start_date: '2025-05-12', end_date: '2026-05-12', status: 'ACTIVE',   price_paid: 1200, discount: 0,   currency: 'SAR', days_remaining: 71,  created_at: '2025-05-12T10:00:00Z' },
  { id: 'ms7',  member: 'm7',  member_name: 'خالد المطيري',       plan: 'gp1', plan_name: 'باقة شهرية',       start_date: '2026-03-01', end_date: '2026-04-01', status: 'ACTIVE',   price_paid: 300,  discount: 0,   currency: 'SAR', days_remaining: 30,  created_at: '2026-03-01T08:00:00Z' },
  { id: 'ms9',  member: 'm9',  member_name: 'طارق الرشيد',        plan: 'gp4', plan_name: 'باقة سنوية VIP',   start_date: '2025-07-20', end_date: '2026-07-20', status: 'ACTIVE',   price_paid: 1800, discount: 0,   currency: 'SAR', days_remaining: 140, created_at: '2025-07-20T08:00:00Z' },
  { id: 'ms10', member: 'm10', member_name: 'منال السبيعي',        plan: 'gp2', plan_name: 'باقة ثلاثة أشهر', start_date: '2026-03-01', end_date: '2026-06-01', status: 'ACTIVE',   price_paid: 750,  discount: 0,   currency: 'SAR', days_remaining: 91,  created_at: '2026-03-01T10:00:00Z' },

  // ── تنتهي قريباً (أقل من 7 أيام) ─────────────────────────────────────────
  { id: 'ms4',  member: 'm4',  member_name: 'نورة القحطاني',      plan: 'gp1', plan_name: 'باقة شهرية',       start_date: '2026-02-10', end_date: '2026-03-05', status: 'ACTIVE',   price_paid: 300,  discount: 0,   currency: 'SAR', days_remaining: 3,   created_at: '2026-02-10T07:30:00Z' },
  { id: 'ms11', member: 'm11', member_name: 'بدر الدوسري',         plan: 'gp1', plan_name: 'باقة شهرية',       start_date: '2026-02-15', end_date: '2026-03-06', status: 'ACTIVE',   price_paid: 300,  discount: 0,   currency: 'SAR', days_remaining: 4,   created_at: '2026-02-15T07:00:00Z' },

  // ── مجمّدة ─────────────────────────────────────────────────────────────────
  { id: 'ms3',  member: 'm3',  member_name: 'فيصل الشمري',        plan: 'gp2', plan_name: 'باقة ثلاثة أشهر', start_date: '2026-01-01', end_date: '2026-05-10', status: 'FROZEN',   price_paid: 750,  discount: 0,   currency: 'SAR', days_remaining: 69,  created_at: '2026-01-01T10:00:00Z' },
  { id: 'ms12', member: 'm12', member_name: 'ليلى الجهني',         plan: 'gp3', plan_name: 'باقة سنوية',       start_date: '2025-10-01', end_date: '2026-10-01', status: 'FROZEN',   price_paid: 1200, discount: 0,   currency: 'SAR', days_remaining: 213, created_at: '2025-10-01T09:30:00Z' },

  // ── منتهية ─────────────────────────────────────────────────────────────────
  { id: 'ms5a', member: 'm5',  member_name: 'عبدالله الزهراني',    plan: 'gp1', plan_name: 'باقة شهرية',       start_date: '2025-10-01', end_date: '2025-11-01', status: 'EXPIRED',  price_paid: 300,  discount: 0,   currency: 'SAR', days_remaining: 0,   created_at: '2025-10-01T08:00:00Z' },
  { id: 'ms8a', member: 'm8',  member_name: 'هنوف العنزي',         plan: 'gp2', plan_name: 'باقة ثلاثة أشهر', start_date: '2025-06-01', end_date: '2025-09-01', status: 'EXPIRED',  price_paid: 750,  discount: 0,   currency: 'SAR', days_remaining: 0,   created_at: '2025-06-01T09:00:00Z' },

  // ── سجل قديم (تجديدات سابقة) ──────────────────────────────────────────────
  { id: 'ms1-old', member: 'm1', member_name: 'محمد العتيبي',  plan: 'gp1', plan_name: 'باقة شهرية', start_date: '2026-02-01', end_date: '2026-03-01', status: 'EXPIRED', price_paid: 300, discount: 0, currency: 'SAR', days_remaining: 0, created_at: '2026-02-01T08:00:00Z' },
  { id: 'ms2-old', member: 'm2', member_name: 'سارة الغامدي', plan: 'gp3', plan_name: 'باقة سنوية',  start_date: '2024-10-01', end_date: '2025-10-01', status: 'EXPIRED', price_paid: 1200, discount: 0, currency: 'SAR', days_remaining: 0, created_at: '2024-10-01T09:00:00Z' },
];

// ── Revenue chart data ────────────────────────────────────────────────────────
export const MOCK_REVENUE_CHART = [
  { name: 'سبتمبر', revenue: 11200, members: 8  },
  { name: 'أكتوبر',  revenue: 13800, members: 10 },
  { name: 'نوفمبر',  revenue: 12400, members: 9  },
  { name: 'ديسمبر',  revenue: 16900, members: 12 },
  { name: 'يناير',   revenue: 15300, members: 11 },
  { name: 'فبراير',  revenue: 18450, members: 12 },
];

// ── Attendance chart ──────────────────────────────────────────────────────────
export const MOCK_ATTENDANCE_WEEK = [
  { day: 'السبت',    count: 14 },
  { day: 'الأحد',    count: 18 },
  { day: 'الاثنين',  count: 22 },
  { day: 'الثلاثاء', count: 19 },
  { day: 'الأربعاء', count: 17 },
  { day: 'الخميس',   count: 21 },
  { day: 'الجمعة',   count: 10 },
];

// ── Platform subscription plans (SaaS plans) ──────────────────────────────────
export const MOCK_SAAS_PLANS = [
  {
    id: 'sp1',
    name: 'أساسية',
    slug: 'basic',
    price_monthly: 199,
    price_yearly: 1990,
    max_members: 100,
    max_staff: 3,
    max_storage_gb: 5,
    features: ['إدارة الأعضاء', 'تسجيل الحضور', 'الفواتير الأساسية', 'تقرير شهري'],
    color: 'border-border',
    badge: null,
  },
  {
    id: 'sp2',
    name: 'احترافية',
    slug: 'professional',
    price_monthly: 399,
    price_yearly: 3990,
    max_members: 500,
    max_staff: 10,
    max_storage_gb: 20,
    features: ['كل مميزات الأساسية', 'تقارير متقدمة', 'رفع الملفات', 'تطبيق الجوال', 'دعم أولوية'],
    color: 'border-primary',
    badge: 'الأكثر شيوعاً',
  },
  {
    id: 'sp3',
    name: 'مؤسسية',
    slug: 'enterprise',
    price_monthly: 799,
    price_yearly: 7990,
    max_members: -1,
    max_staff: -1,
    max_storage_gb: 100,
    features: ['كل مميزات الاحترافية', 'دومين مخصص', 'علامة تجارية خاصة', 'فروع متعددة', 'مدير حساب مخصص', 'SLA 99.9%'],
    color: 'border-warning',
    badge: 'للشركات',
  },
];

// Current SaaS subscription (guest demo = احترافية trial)
export const MOCK_CURRENT_SUBSCRIPTION = {
  plan: MOCK_SAAS_PLANS[1],
  status: 'TRIAL',
  trial_end: new Date(Date.now() + 12 * 86400000).toISOString(),
  billing_cycle: 'monthly' as const,
  next_billing: new Date(Date.now() + 12 * 86400000).toISOString(),
  amount: 399,
};

// ── Notifications ──────────────────────────────────────────────────────────────
export const MOCK_NOTIFICATIONS = [
  { id: 'n1', type: 'EXPIRING', title: 'اشتراك يوشك على الانتهاء', body: 'اشتراك نورة القحطاني ينتهي خلال 3 أيام', time: '2026-03-02T07:00:00Z', read: false, href: '/members/m4' },
  { id: 'n2', type: 'EXPIRING', title: 'اشتراك يوشك على الانتهاء', body: 'اشتراك بدر الدوسري ينتهي خلال 4 أيام',   time: '2026-03-02T07:00:00Z', read: false, href: '/members/m11' },
  { id: 'n3', type: 'OVERDUE',  title: 'فاتورة متأخرة',            body: 'فاتورة INV-2026-003 للعميل نورة القحطاني متأخرة', time: '2026-03-01T09:00:00Z', read: false, href: '/billing' },
  { id: 'n4', type: 'OVERDUE',  title: 'فاتورة متأخرة',            body: 'فاتورة INV-2025-038 للعميل عبدالله الزهراني متأخرة', time: '2026-02-28T11:00:00Z', read: false, href: '/billing' },
  { id: 'n5', type: 'NEW_MEMBER', title: 'عضو جديد', body: 'انضمت ليلى الجهني للنادي', time: '2026-02-28T09:30:00Z', read: true, href: '/members/m12' },
  { id: 'n6', type: 'NEW_MEMBER', title: 'عضو جديد', body: 'انضم بدر الدوسري للنادي', time: '2026-02-25T10:00:00Z', read: true, href: '/members/m11' },
  { id: 'n7', type: 'PAYMENT',  title: 'دفعة جديدة',              body: 'استلم النادي دفعة 1380 ر.س من طارق الرشيد', time: '2026-02-20T14:00:00Z', read: true, href: '/billing' },
];

// ── Staff ──────────────────────────────────────────────────────────────────────
export const MOCK_STAFF = [
  { id: 'st1', full_name: 'عمر الفيصل',    role: 'TRAINER',   role_label: 'مدرب',        email: 'omar@demo.com',   phone: '+966512345678', status: 'ACTIVE',   joined_at: '2024-09-01', speciality: 'كمال الأجسام' },
  { id: 'st2', full_name: 'هيا السلمان',   role: 'TRAINER',   role_label: 'مدربة',       email: 'haya@demo.com',   phone: '+966523456789', status: 'ACTIVE',   joined_at: '2024-10-15', speciality: 'يوغا وبيلاتيس' },
  { id: 'st3', full_name: 'راشد العجمي',   role: 'CASHIER',   role_label: 'كاشير',       email: 'rashed@demo.com', phone: '+966534567890', status: 'ACTIVE',   joined_at: '2025-01-10', speciality: null },
  { id: 'st4', full_name: 'لمياء المانع',  role: 'RECEPTIONIST', role_label: 'موظفة استقبال', email: 'lamia@demo.com', phone: '+966545678901', status: 'ACTIVE', joined_at: '2025-03-01', speciality: null },
  { id: 'st5', full_name: 'محمود الصاعدي', role: 'TRAINER',   role_label: 'مدرب',        email: 'mahmoud@demo.com', phone: '+966556789012', status: 'INACTIVE', joined_at: '2024-06-01', speciality: 'لياقة بدنية' },
];

// ── Reports — member growth ────────────────────────────────────────────────────
export const MOCK_MEMBER_GROWTH = [
  { month: 'سبتمبر', new_members: 3, total: 7,  churned: 0 },
  { month: 'أكتوبر',  new_members: 2, total: 9,  churned: 0 },
  { month: 'نوفمبر',  new_members: 4, total: 13, churned: 1 },
  { month: 'ديسمبر',  new_members: 2, total: 14, churned: 1 },
  { month: 'يناير',   new_members: 3, total: 17, churned: 0 },
  { month: 'فبراير',  new_members: 3, total: 20, churned: 1 },
];

// ── Reports — plan popularity ──────────────────────────────────────────────────
export const MOCK_PLAN_SALES = [
  { name: 'باقة شهرية',       count: 8, revenue: 2400, fill: 'hsl(var(--primary))' },
  { name: 'باقة سنوية VIP',   count: 3, revenue: 5400, fill: '#f59e0b' },
  { name: 'باقة سنوية',       count: 4, revenue: 4800, fill: '#10b981' },
  { name: 'باقة ثلاثة أشهر',  count: 3, revenue: 2250, fill: '#8b5cf6' },
  { name: 'باقة تجريبية',     count: 2, revenue: 100,  fill: '#6b7280' },
];

// ── Reports — peak hours ───────────────────────────────────────────────────────
export const MOCK_PEAK_HOURS = [
  { hour: '5-6ص',  count: 4 },
  { hour: '6-7ص',  count: 14 },
  { hour: '7-8ص',  count: 19 },
  { hour: '8-9ص',  count: 11 },
  { hour: '9-10ص', count: 8 },
  { hour: '4-5م',  count: 10 },
  { hour: '5-6م',  count: 18 },
  { hour: '6-7م',  count: 22 },
  { hour: '7-8م',  count: 16 },
  { hour: '8-9م',  count: 9 },
];

// ── Reports — retention ────────────────────────────────────────────────────────
export const MOCK_RETENTION = [
  { month: 'أكتوبر',  rate: 88 },
  { month: 'نوفمبر',  rate: 82 },
  { month: 'ديسمبر',  rate: 90 },
  { month: 'يناير',   rate: 85 },
  { month: 'فبراير',  rate: 91 },
];

// ── Member Portal — self-service data ─────────────────────────────────────────

export const MOCK_PORTAL_MEMBERSHIP = {
  id: 'ms1',
  plan_name: 'باقة شهرية',
  category: 'STANDARD' as const,
  start_date: '2026-01-15',
  end_date: '2026-03-15',
  days_remaining: 13,
  status: 'ACTIVE',
  price_paid: 300,
  currency: 'SAR',
  duration_display: 'شهر واحد',
};

export const MOCK_PORTAL_STATS = {
  visits_this_month: 8,
  total_visits: 47,
  active_streak: 3,
  last_visit: '2026-03-01T08:30:00Z',
  member_since: '2024-09-01',
};

export const MOCK_PORTAL_ATTENDANCE = [
  { id: 'pa1', date: '2026-03-01', check_in_at: '2026-03-01T08:30:00Z', check_out_at: '2026-03-01T10:15:00Z', duration_minutes: 105, method: 'QR_CODE' },
  { id: 'pa2', date: '2026-02-27', check_in_at: '2026-02-27T07:45:00Z', check_out_at: '2026-02-27T09:20:00Z', duration_minutes: 95,  method: 'QR_CODE' },
  { id: 'pa3', date: '2026-02-25', check_in_at: '2026-02-25T08:00:00Z', check_out_at: '2026-02-25T09:45:00Z', duration_minutes: 105, method: 'MANUAL' },
  { id: 'pa4', date: '2026-02-22', check_in_at: '2026-02-22T09:00:00Z', check_out_at: '2026-02-22T10:30:00Z', duration_minutes: 90,  method: 'QR_CODE' },
  { id: 'pa5', date: '2026-02-20', check_in_at: '2026-02-20T07:30:00Z', check_out_at: '2026-02-20T09:00:00Z', duration_minutes: 90,  method: 'QR_CODE' },
  { id: 'pa6', date: '2026-02-18', check_in_at: '2026-02-18T08:15:00Z', check_out_at: '2026-02-18T10:00:00Z', duration_minutes: 105, method: 'QR_CODE' },
  { id: 'pa7', date: '2026-02-15', check_in_at: '2026-02-15T09:30:00Z', check_out_at: '2026-02-15T11:00:00Z', duration_minutes: 90,  method: 'MANUAL' },
  { id: 'pa8', date: '2026-02-12', check_in_at: '2026-02-12T07:00:00Z', check_out_at: '2026-02-12T08:45:00Z', duration_minutes: 105, method: 'QR_CODE' },
];

export const MOCK_PORTAL_INVOICES = [
  { id: 'pi1', invoice_number: 'INV-2026-001', description: 'باقة شهرية — يناير 2026', amount: 300, status: 'PAID',    issued_date: '2025-12-15', paid_date: '2025-12-15', currency: 'SAR' },
  { id: 'pi2', invoice_number: 'INV-2025-044', description: 'باقة شهرية — ديسمبر 2025', amount: 300, status: 'PAID',  issued_date: '2025-11-15', paid_date: '2025-11-16', currency: 'SAR' },
  { id: 'pi3', invoice_number: 'INV-2025-038', description: 'باقة شهرية — نوفمبر 2025', amount: 300, status: 'PAID',  issued_date: '2025-10-15', paid_date: '2025-10-18', currency: 'SAR' },
];

// ── Trainer ↔ Member Assignments ──────────────────────────────────────────────
// st1 = عمر الفيصل (كمال الأجسام) → م1,م7,م9,م11
// st2 = هيا السلمان (يوغا)          → م2,م4,م6,م10,م12
// st5 = محمود الصاعدي (لياقة)       → م3 (غير نشط لكن البيانات موجودة)

export const MOCK_TRAINER_ASSIGNMENTS: TrainerMemberAssignment[] = [
  { id: 'ta1',  trainer: 'st1', trainer_name: 'عمر الفيصل',    member: 'm1',  member_name: 'محمد العتيبي',   assigned_at: '2026-01-10T08:00:00Z', notes: 'برنامج كمال أجسام مكثف' },
  { id: 'ta2',  trainer: 'st1', trainer_name: 'عمر الفيصل',    member: 'm7',  member_name: 'خالد المطيري',   assigned_at: '2026-02-01T08:00:00Z', notes: 'تضخيم وبناء عضلات' },
  { id: 'ta3',  trainer: 'st1', trainer_name: 'عمر الفيصل',    member: 'm9',  member_name: 'طارق الرشيد',    assigned_at: '2025-12-15T08:00:00Z', notes: 'VIP — 3 جلسات أسبوعياً' },
  { id: 'ta4',  trainer: 'st1', trainer_name: 'عمر الفيصل',    member: 'm11', member_name: 'بدر الدوسري',    assigned_at: '2026-02-15T09:00:00Z' },
  { id: 'ta5',  trainer: 'st2', trainer_name: 'هيا السلمان',   member: 'm2',  member_name: 'سارة الغامدي',   assigned_at: '2025-11-01T09:00:00Z', notes: 'VIP — يوغا + تنفس' },
  { id: 'ta6',  trainer: 'st2', trainer_name: 'هيا السلمان',   member: 'm4',  member_name: 'نورة القحطاني',  assigned_at: '2026-01-20T09:00:00Z' },
  { id: 'ta7',  trainer: 'st2', trainer_name: 'هيا السلمان',   member: 'm6',  member_name: 'ريم الحربي',     assigned_at: '2025-10-05T09:00:00Z', notes: 'بيلاتيس + يوغا' },
  { id: 'ta8',  trainer: 'st2', trainer_name: 'هيا السلمان',   member: 'm10', member_name: 'منال السبيعي',   assigned_at: '2026-03-01T08:00:00Z' },
  { id: 'ta9',  trainer: 'st2', trainer_name: 'هيا السلمان',   member: 'm12', member_name: 'ليلى الجهني',    assigned_at: '2025-12-01T09:00:00Z' },
  { id: 'ta10', trainer: 'st5', trainer_name: 'محمود الصاعدي', member: 'm3',  member_name: 'فيصل الشمري',    assigned_at: '2025-09-01T10:00:00Z' },
];

// ── Training Sessions ──────────────────────────────────────────────────────────
// جلسات الأسبوع الحالي + القادم

export const MOCK_TRAINING_SESSIONS: TrainingSession[] = [
  // ── عمر الفيصل sessions ───────────────────────────────────────────────────
  { id: 'ts1',  trainer: 'st1', trainer_name: 'عمر الفيصل',  title: 'تدريب صدر وترايسبس',  description: 'تمارين ضغط وتمديدات',      date: '2026-03-02', start_time: '07:00', end_time: '08:30', location: 'قاعة الأثقال A', member_ids: ['m1','m7'],              member_names: ['محمد العتيبي','خالد المطيري'],                status: 'COMPLETED', created_at: '2026-02-25T10:00:00Z' },
  { id: 'ts2',  trainer: 'st1', trainer_name: 'عمر الفيصل',  title: 'تدريب VIP خاص',       description: 'جلسة مكثفة 90 دقيقة',      date: '2026-03-02', start_time: '09:00', end_time: '10:30', location: 'قاعة VIP',         member_ids: ['m9'],                    member_names: ['طارق الرشيد'],                                status: 'COMPLETED', created_at: '2026-02-25T10:00:00Z' },
  { id: 'ts3',  trainer: 'st1', trainer_name: 'عمر الفيصل',  title: 'تدريب ظهر وبايسبس',   description: 'سحب وعقلة',                 date: '2026-03-04', start_time: '07:00', end_time: '08:30', location: 'قاعة الأثقال A', member_ids: ['m1','m7','m11'],          member_names: ['محمد العتيبي','خالد المطيري','بدر الدوسري'],  status: 'SCHEDULED', created_at: '2026-02-25T10:00:00Z' },
  { id: 'ts4',  trainer: 'st1', trainer_name: 'عمر الفيصل',  title: 'تدريب كارديو وأرجل',  description: 'تردميل + squat + lunges',   date: '2026-03-05', start_time: '07:00', end_time: '08:00', location: 'قاعة الكارديو',   member_ids: ['m9','m11'],               member_names: ['طارق الرشيد','بدر الدوسري'],                  status: 'SCHEDULED', created_at: '2026-02-26T08:00:00Z' },
  { id: 'ts5',  trainer: 'st1', trainer_name: 'عمر الفيصل',  title: 'تدريب أكتاف وكور',    description: 'ضغط كتف + plank',          date: '2026-03-07', start_time: '08:00', end_time: '09:30', location: 'قاعة الأثقال A', member_ids: ['m1','m7','m9'],           member_names: ['محمد العتيبي','خالد المطيري','طارق الرشيد'],  status: 'SCHEDULED', created_at: '2026-02-26T09:00:00Z' },
  { id: 'ts6',  trainer: 'st1', trainer_name: 'عمر الفيصل',  title: 'جلسة مراجعة أداء',    description: 'قياسات وتعديل البرنامج',    date: '2026-03-09', start_time: '09:00', end_time: '10:00', location: 'الاستقبال',        member_ids: ['m1','m7','m9','m11'],     member_names: ['محمد العتيبي','خالد المطيري','طارق الرشيد','بدر الدوسري'], status: 'SCHEDULED', created_at: '2026-02-27T10:00:00Z' },

  // ── هيا السلمان sessions ──────────────────────────────────────────────────
  { id: 'ts7',  trainer: 'st2', trainer_name: 'هيا السلمان', title: 'يوغا صباحية',          description: 'تمارين إطالة وتنفس',        date: '2026-03-02', start_time: '08:00', end_time: '09:00', location: 'قاعة اليوغا',     member_ids: ['m2','m4','m6'],           member_names: ['سارة الغامدي','نورة القحطاني','ريم الحربي'],  status: 'COMPLETED', created_at: '2026-02-24T09:00:00Z' },
  { id: 'ts8',  trainer: 'st2', trainer_name: 'هيا السلمان', title: 'بيلاتيس',               description: 'تقوية العضلة الوسطى',       date: '2026-03-03', start_time: '09:00', end_time: '10:00', location: 'قاعة اليوغا',     member_ids: ['m6','m10','m12'],         member_names: ['ريم الحربي','منال السبيعي','ليلى الجهني'],    status: 'SCHEDULED', created_at: '2026-02-24T09:00:00Z' },
  { id: 'ts9',  trainer: 'st2', trainer_name: 'هيا السلمان', title: 'جلسة VIP سارة',        description: 'برنامج خاص متكامل',         date: '2026-03-04', start_time: '08:00', end_time: '09:30', location: 'قاعة VIP',         member_ids: ['m2'],                    member_names: ['سارة الغامدي'],                               status: 'SCHEDULED', created_at: '2026-02-25T08:00:00Z' },
  { id: 'ts10', trainer: 'st2', trainer_name: 'هيا السلمان', title: 'يوغا + تأمل',           description: 'تمارين تنفس وتأمل',         date: '2026-03-05', start_time: '08:00', end_time: '09:00', location: 'قاعة اليوغا',     member_ids: ['m2','m4','m6','m10'],     member_names: ['سارة الغامدي','نورة القحطاني','ريم الحربي','منال السبيعي'], status: 'SCHEDULED', created_at: '2026-02-25T09:00:00Z' },
  { id: 'ts11', trainer: 'st2', trainer_name: 'هيا السلمان', title: 'تمارين مرونة',          description: 'إطالة شاملة',               date: '2026-03-07', start_time: '09:00', end_time: '10:00', location: 'قاعة اليوغا',     member_ids: ['m6','m10','m12'],         member_names: ['ريم الحربي','منال السبيعي','ليلى الجهني'],    status: 'SCHEDULED', created_at: '2026-02-26T09:00:00Z' },
];

// ── Announcements ──────────────────────────────────────────────────────────────

export const MOCK_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann1',
    title: '🎉 عرض رمضان الخاص',
    body: 'احصل على خصم 30% عند تجديد اشتراكك قبل 15 رمضان. العرض ساري حتى نهاية الشهر الكريم.',
    audience: 'ALL',
    priority: 'HIGH',
    is_active: true,
    starts_at: '2026-03-01T00:00:00Z',
    ends_at: '2026-03-31T23:59:59Z',
    created_by: 'admin',
    created_by_name: 'مدير النادي',
    created_at: '2026-03-01T08:00:00Z',
  },
  {
    id: 'ann2',
    title: '🔧 صيانة دوريتين الأربعاء',
    body: 'سيتم إغلاق قاعة الكارديو يوم الأربعاء 4 مارس من الساعة 2م حتى 5م لأعمال الصيانة الدورية.',
    audience: 'ALL',
    priority: 'NORMAL',
    is_active: true,
    starts_at: '2026-03-02T00:00:00Z',
    ends_at: '2026-03-04T17:00:00Z',
    created_by: 'admin',
    created_by_name: 'مدير النادي',
    created_at: '2026-03-02T07:00:00Z',
  },
  {
    id: 'ann3',
    title: '📋 تعليمات جديدة للموظفين',
    body: 'يرجى مراجعة البروتوكول الجديد لتسجيل حضور الأعضاء عبر QR. التدريب في غرفة الاجتماعات الخميس الساعة 10ص.',
    audience: 'STAFF',
    priority: 'HIGH',
    is_active: true,
    starts_at: '2026-03-02T00:00:00Z',
    ends_at: '2026-03-06T12:00:00Z',
    created_by: 'admin',
    created_by_name: 'مدير النادي',
    created_at: '2026-03-02T08:00:00Z',
  },
  {
    id: 'ann4',
    title: '💪 دروس جماعية جديدة',
    body: 'ابتداءً من الأحد القادم، سيتوفر درس Zumba كل يوم أحد وثلاثاء الساعة 7م. مجاني لأعضاء الباقة السنوية.',
    audience: 'MEMBERS',
    priority: 'NORMAL',
    is_active: true,
    starts_at: '2026-03-03T00:00:00Z',
    ends_at: null,
    created_by: 'admin',
    created_by_name: 'مدير النادي',
    created_at: '2026-03-02T09:00:00Z',
  },
];

// ── Platform Admin — SaaS management data ─────────────────────────────────────
export const MOCK_PLATFORM_STATS = {
  total_tenants: 24,
  active_tenants: 21,
  trial_tenants: 5,
  churned_this_month: 1,
  mrr: 8241,
  mrr_growth: 12.4,
  arr: 98892,
  total_members_across_platform: 3847,
  total_staff_across_platform: 218,
  avg_members_per_tenant: 160,
  platform_uptime: 99.97,
};

export const MOCK_MRR_CHART = [
  { month: 'أغسـ 2025', mrr: 5100 },
  { month: 'سبتـ 2025', mrr: 5800 },
  { month: 'أكتـ 2025', mrr: 6400 },
  { month: 'نوفـ 2025', mrr: 6950 },
  { month: 'ديسـ 2025', mrr: 7300 },
  { month: 'يناـ 2026', mrr: 7780 },
  { month: 'فبرـ 2026', mrr: 8241 },
];

export const MOCK_PLAN_DISTRIBUTION = [
  { name: 'أساسية',    count: 8,  revenue: 1592, color: '#6b7280' },
  { name: 'احترافية', count: 11, revenue: 4389, color: '#3b82f6' },
  { name: 'مؤسسية',   count: 5,  revenue: 3995, color: '#f59e0b' },
];

export const MOCK_TENANTS = [
  { id: 't1',  name: 'نادي الفجر الرياضي',       slug: 'alfajr',     plan: 'احترافية', plan_id: 'sp2', status: 'ACTIVE',  members: 312, staff: 18, mrr: 399,  created_at: '2024-06-10', trial_end: null,         city: 'الرياض',      admin_email: 'admin@alfajr.sa' },
  { id: 't2',  name: 'أكاديمية النخبة للياقة',   slug: 'nukhba',     plan: 'مؤسسية',   plan_id: 'sp3', status: 'ACTIVE',  members: 520, staff: 32, mrr: 799,  created_at: '2024-03-22', trial_end: null,         city: 'جدة',          admin_email: 'info@nukhba-fitness.com' },
  { id: 't3',  name: 'نادي الرياضة الحديثة',     slug: 'modern',     plan: 'أساسية',   plan_id: 'sp1', status: 'ACTIVE',  members: 89,  staff: 5,  mrr: 199,  created_at: '2024-09-01', trial_end: null,         city: 'الدمام',       admin_email: 'modern.gym@hotmail.com' },
  { id: 't4',  name: 'فيت زون',                  slug: 'fitzone',    plan: 'احترافية', plan_id: 'sp2', status: 'TRIAL',   members: 44,  staff: 4,  mrr: 399,  created_at: '2026-02-10', trial_end: '2026-03-10', city: 'الرياض',      admin_email: 'owner@fitzone.sa' },
  { id: 't5',  name: 'مركز القوة للياقة البدنية', slug: 'quwwa',     plan: 'أساسية',   plan_id: 'sp1', status: 'ACTIVE',  members: 130, staff: 7,  mrr: 199,  created_at: '2024-11-15', trial_end: null,         city: 'مكة المكرمة', admin_email: 'quwwa.center@gmail.com' },
  { id: 't6',  name: 'ليدي فيتنس',               slug: 'ladyfitness', plan: 'احترافية', plan_id: 'sp2', status: 'ACTIVE', members: 278, staff: 14, mrr: 399,  created_at: '2024-07-04', trial_end: null,         city: 'جدة',          admin_email: 'admin@ladyfitness.sa' },
  { id: 't7',  name: 'نادي الأبطال',              slug: 'abthal',    plan: 'مؤسسية',   plan_id: 'sp3', status: 'ACTIVE',  members: 610, staff: 41, mrr: 799,  created_at: '2024-01-18', trial_end: null,         city: 'الرياض',      admin_email: 'contact@abthal-club.com' },
  { id: 't8',  name: 'بودي شيب',                 slug: 'bodyshape',  plan: 'أساسية',   plan_id: 'sp1', status: 'TRIAL',   members: 28,  staff: 3,  mrr: 199,  created_at: '2026-02-20', trial_end: '2026-03-20', city: 'عبها',         admin_email: 'bodyshape.abha@mail.com' },
  { id: 't9',  name: 'فلكس جيم',                 slug: 'flexgym',   plan: 'احترافية', plan_id: 'sp2', status: 'SUSPENDED', members: 95, staff: 6, mrr: 0,    created_at: '2024-08-11', trial_end: null,         city: 'تبوك',         admin_email: 'flexgym.tbk@email.com' },
  { id: 't10', name: 'نادي الشموخ',               slug: 'shumokh',   plan: 'احترافية', plan_id: 'sp2', status: 'ACTIVE',  members: 195, staff: 11, mrr: 399,  created_at: '2024-05-30', trial_end: null,         city: 'المدينة',      admin_email: 'shumokh.gym@outlook.com' },
];

