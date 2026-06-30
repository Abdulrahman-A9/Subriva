// ============================================================
// AtlasCore — Shared Types
// Used by: Next.js web app + React Native mobile app
// ============================================================

// ─── Auth ─────────────────────────────────────────────────────────────────────

export type UserRole =
  | 'PLATFORM_ADMIN'
  | 'TENANT_ADMIN'
  | 'TENANT_STAFF'
  | 'TENANT_MEMBER';

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone?: string | null;
  avatar_url?: string | null;
  role: UserRole;
  tenant_id?: string | null;
  is_verified: boolean;
  is_2fa_enabled: boolean;
  preferences: Record<string, unknown>;
  created_at: string;
  last_seen_at?: string | null;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginResponse {
  requires_2fa: boolean;
  tokens?: AuthTokens;
  user?: Pick<User, 'id' | 'email' | 'role' | 'tenant_id'> & { full_name: string };
  user_id?: string; // only when requires_2fa = true
}

// ─── Tenant ───────────────────────────────────────────────────────────────────

export type TenantStatus = 'ACTIVE' | 'TRIAL' | 'SUSPENDED' | 'CANCELLED' | 'PENDING';
export type TenantIndustry = 'GYM' | 'CLINIC' | 'SCHOOL' | 'COWORKING' | 'OTHER';

export interface TenantSettings {
  logo_url?: string | null;
  favicon_url?: string | null;
  app_name?: string;
  color_primary: string;
  color_secondary: string;
  color_accent: string;
  dark_mode_default: boolean;
  language: 'ar' | 'en';
  currency: string;
  timezone: string;
  date_format?: string;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  industry: TenantIndustry;
  owner_email: string;
  owner_name: string;
  phone?: string;
  city?: string;
  country: string;
  timezone: string;
  status: TenantStatus;
  trial_ends_at?: string | null;
  custom_domain?: string | null;
  plan_name?: string;
  settings: TenantSettings;
  created_at: string;
}

export interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string;
  price_monthly: number;
  price_yearly: number;
  max_members: number;
  max_staff: number;
  max_storage_gb: number;
  max_branches: number;
  has_attendance: boolean;
  has_billing: boolean;
  has_reports: boolean;
  has_mobile_app: boolean;
  has_custom_domain: boolean;
  has_whitelabel: boolean;
  has_multi_branch: boolean;
  has_advanced_reports: boolean;
}

// ─── Members ──────────────────────────────────────────────────────────────────

export type MemberStatus = 'ACTIVE' | 'INACTIVE' | 'FROZEN' | 'EXPIRED';
export type MemberGender = 'M' | 'F' | 'O';

export interface Member {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone?: string;
  gender?: MemberGender;
  date_of_birth?: string | null;
  photo_url?: string | null;
  member_number: string;
  status: MemberStatus;
  active_membership?: ActiveMembershipSummary | null;
  created_at: string;
}

export interface ActiveMembershipSummary {
  id: string;
  plan: string;
  end_date: string;
  days_remaining: number;
  status: string;
}

export type MembershipStatus = 'ACTIVE' | 'EXPIRED' | 'FROZEN' | 'CANCELLED';

export interface Membership {
  id: string;
  member: string;
  member_name: string;
  plan: string;
  plan_name: string;
  start_date: string;
  end_date: string;
  status: MembershipStatus;
  price_paid: number;
  discount: number;
  currency: string;
  days_remaining: number;
  created_at: string;
}

// ─── Attendance ───────────────────────────────────────────────────────────────

export type CheckInMethod = 'MANUAL' | 'QR_CODE' | 'RFID' | 'APP';

export interface AttendanceRecord {
  id: string;
  member: string;
  member_name: string;
  branch?: string | null;
  check_in_at: string;
  check_out_at?: string | null;
  method: CheckInMethod;
  duration_minutes?: number | null;
}

// ─── Membership Plans (Gym level) ─────────────────────────────────────────────

export type DurationUnit = 'DAYS' | 'MONTHS' | 'YEARS';
export type PlanCategory = 'STANDARD' | 'PREMIUM' | 'VIP' | 'KIDS' | 'CORPORATE' | 'TRIAL';

export interface GymMembershipPlan {
  id: string;
  name: string;
  description?: string;
  category: PlanCategory;
  price: number;
  currency: string;
  duration_value: number;
  duration_unit: DurationUnit;
  duration_display: string;
  freeze_allowed_days: number;
  is_active: boolean;
  is_visible: boolean;
}

// ─── Billing ──────────────────────────────────────────────────────────────────

export type InvoiceStatus = 'DRAFT' | 'PENDING' | 'PAID' | 'PARTIAL' | 'OVERDUE' | 'REFUNDED' | 'VOID';
export type PaymentMethod = 'CASH' | 'CREDIT_CARD' | 'MADA' | 'APPLE_PAY' | 'BANK_TRANSFER' | 'STRIPE' | 'MOYASAR';

export interface Invoice {
  id: string;
  member: string;
  member_name: string;
  invoice_number: string;
  subtotal: number;
  discount: number;
  tax_rate: number;
  tax_amount: number;
  total: number;
  amount_paid: number;
  balance_due: number;
  currency: string;
  status: InvoiceStatus;
  due_date?: string | null;
  paid_at?: string | null;
  payments: Payment[];
  created_at: string;
}

export interface Payment {
  id: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: string;
  created_at: string;
}

export interface BillingSummary {
  total_revenue_this_month: number;
  pending_invoices_count: number;
  pending_invoices_amount: number;
  overdue_count: number;
  total_paid_all_time: number;
}

// ─── Staff User ─────────────────────────────────────────────────────────────────

export interface StaffUser {
  id: string;
  email: string;
  full_name: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
  last_seen_at: string | null;
  created_at: string;
  temp_password?: string; // only returned on invite
}

// ─── Dashboard Summary ────────────────────────────────────────────────────

export interface AttendanceDay {
  date: string;
  day: string;
  count: number;
}

export interface ExpiringMembership {
  id: string;
  member_id: string;
  member_name: string;
  plan_name: string;
  end_date: string;
  days_remaining: number;
  status: string;
}

export interface DashboardSummary {
  members: {
    total: number;
    active: number;
    new_this_month: number;
    expiring_7_days: number;
  };
  attendance: {
    today: number;
    week: AttendanceDay[];
  };
  billing: {
    revenue_this_month: number;
    pending_invoices_count: number;
    overdue_invoices_count: number;
  };
  expiring_memberships: ExpiringMembership[];
}

// ─── Notifications ────────────────────────────────────────────────────────────

export interface Notification {
  id: string;
  notification_type: string;
  title: string;
  message: string;
  is_read: boolean;
  action_url?: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  read_at?: string | null;
}

// ─── Training Sessions ────────────────────────────────────────────────────────

export type SessionStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';

export interface TrainingSession {
  id: string;
  trainer: string;          // UUID
  trainer_name: string;
  title: string;
  description?: string;
  date: string;             // YYYY-MM-DD
  start_time: string;       // HH:MM
  end_time: string;         // HH:MM
  location?: string;
  member_ids: string[];
  member_names: string[];
  status: SessionStatus;
  created_at: string;
}

export interface TrainerMemberAssignment {
  id: string;
  trainer: string;
  trainer_name: string;
  member: string;
  member_name: string;
  assigned_at: string;
  notes?: string;
}

// ─── Gym Classes & Bookings ───────────────────────────────────────────────────

export interface GymClass {
  id: string;
  name: string;
  description?: string;
  instructor?: string | null;
  instructor_display: string;
  instructor_name?: string;
  duration_minutes: number;
  max_capacity: number;
  location?: string;
  color: string;
  is_active: boolean;
  upcoming_count: number;
  created_at: string;
}

export type ScheduleStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';

export interface ClassSchedule {
  id: string;
  gym_class: string;
  class_name: string;
  class_color: string;
  instructor_name: string;
  location?: string;
  duration_minutes: number;
  date: string;
  start_time: string;
  end_time: string;
  max_capacity: number;
  booked_count: number;
  available_spots: number;
  status: ScheduleStatus;
  notes?: string;
  created_at: string;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED' | 'ATTENDED' | 'NO_SHOW';

export interface ClassBooking {
  id: string;
  schedule: string;
  member: string;
  member_name: string;
  member_number: string;
  class_name: string;
  schedule_date: string;
  schedule_time: string;
  status: BookingStatus;
  booked_at: string;
  cancelled_at?: string | null;
  notes?: string;
}

// ─── Fitness Measurements ─────────────────────────────────────────────────────

export interface FitnessMeasurement {
  id: string;
  member: string;
  member_name: string;
  recorded_by?: string | null;
  recorded_by_name?: string | null;
  date: string;
  weight_kg?: number | null;
  height_cm?: number | null;
  body_fat_pct?: number | null;
  muscle_mass_kg?: number | null;
  bmi?: number | null;
  chest_cm?: number | null;
  waist_cm?: number | null;
  hips_cm?: number | null;
  arm_cm?: number | null;
  thigh_cm?: number | null;
  resting_hr_bpm?: number | null;
  blood_pressure?: string;
  notes?: string;
  created_at: string;
}

// ─── Contracts ────────────────────────────────────────────────────────────────

export interface ContractTemplate {
  id: string;
  name: string;
  title: string;
  body: string;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
}

export type ContractStatus = 'PENDING' | 'SIGNED' | 'EXPIRED' | 'REVOKED';

export interface MemberContract {
  id: string;
  template: string;
  template_name: string;
  contract_title: string;
  member: string;
  member_name: string;
  membership?: string | null;
  rendered_body: string;
  status: ContractStatus;
  signed_at?: string | null;
  signature?: string;
  issued_at: string;
  expires_at?: string | null;
}

// ─── POS ─────────────────────────────────────────────────────────────────────

export interface ProductCategory {
  id: string;
  name: string;
  icon?: string;
  order: number;
}

export interface Product {
  id: string;
  category?: string | null;
  category_name?: string | null;
  name: string;
  description?: string;
  sku?: string;
  price: number;
  cost_price: number;
  stock: number;
  track_stock: boolean;
  is_active: boolean;
  image_url?: string | null;
  created_at: string;
}

export interface SaleItem {
  id: string;
  product: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface Sale {
  id: string;
  sale_number: string;
  member?: string | null;
  member_name?: string | null;
  cashier?: string | null;
  cashier_name?: string | null;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  payment_method: 'CASH' | 'CARD' | 'WALLET' | 'ONLINE';
  notes?: string;
  created_at: string;
}

export interface PosSummary {
  today_revenue: number;
  today_sales: number;
}

// ─── Announcements ────────────────────────────────────────────────────────────

export type AnnouncementAudience = 'ALL' | 'STAFF' | 'MEMBERS';
export type AnnouncementPriority = 'LOW' | 'NORMAL' | 'HIGH';

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: AnnouncementAudience;
  priority: AnnouncementPriority;
  is_active: boolean;
  starts_at: string;
  ends_at?: string | null;
  created_by: string;
  created_by_name: string;
  created_at: string;
}

// ─── Coupons ─────────────────────────────────────────────────────────────────

export type CouponDiscountType = 'PERCENTAGE' | 'FIXED';
export type CouponStatus = 'ACTIVE' | 'INACTIVE' | 'EXPIRED';
export type CouponAppliesTo = 'ALL' | 'POS' | 'MEMBERSHIP';

export interface Coupon {
  id: string;
  code: string;
  name: string;
  description?: string;
  discount_type: CouponDiscountType;
  discount_value: number;
  max_discount?: number | null;
  min_order_value: number;
  usage_limit?: number | null;
  usage_count: number;
  applies_to: CouponAppliesTo;
  is_active: boolean;
  valid_from: string;
  valid_until?: string | null;
  status: CouponStatus;
  created_by_name?: string;
  created_at: string;
}

export interface CouponValidationResult {
  valid: boolean;
  coupon_id?: string;
  code?: string;
  name?: string;
  discount_type?: CouponDiscountType;
  discount_value?: number;
  discount_amount?: number;
  final_total?: number;
  error?: string;
}

// ─── Chat / Messaging ────────────────────────────────────────────────────────

export type ChatRoomType = 'DIRECT' | 'GROUP' | 'SUPPORT';
export type ChatMessageType = 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM';

export interface ChatRoomMember {
  user_id: string;
  full_name: string;
  email: string;
  role: string;
  joined_at: string;
  last_read_at: string | null;
  is_admin: boolean;
}

export interface ChatLastMessage {
  id: string;
  content: string;
  sender_name: string;
  created_at: string;
}

export interface ChatRoom {
  id: string;
  name: string;
  room_type: ChatRoomType;
  members_info: ChatRoomMember[];
  last_message: ChatLastMessage | null;
  unread_count: number;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  room: string;
  sender_id: string | null;
  sender_name: string;
  content: string;
  message_type: ChatMessageType;
  file_url?: string | null;
  is_deleted: boolean;
  created_at: string;
}

// ─── API Response Wrappers ────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  pagination: {
    count: number;
    total_pages: number;
    current_page: number;
    next: string | null;
    previous: string | null;
  };
  results: T[];
}

export interface ApiError {
  success: false;
  error: {
    status_code: number;
    message: string;
    details: Record<string, unknown>;
  };
}

