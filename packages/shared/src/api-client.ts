// ============================================================
// AtlasCore — Shared API Client
// Works in Next.js (browser/server) AND React Native
// ============================================================

import type {
  AuthTokens, LoginResponse, User,
  Member, Membership, AttendanceRecord,
  GymMembershipPlan, Invoice, BillingSummary,
  Notification, PaginatedResponse, Tenant,
  TenantSettings, Plan, StaffUser, DashboardSummary,
  Announcement,
  // Phase 1
  TrainingSession, TrainerMemberAssignment,
  GymClass, ClassSchedule, ClassBooking,
  FitnessMeasurement,
  ContractTemplate, MemberContract,
  ProductCategory, Product, Sale, PosSummary,
  // Phase 2
  Coupon, CouponValidationResult,
  // Chat
  ChatRoom, ChatMessage,
} from './types';

// ─── Token Storage Interface ──────────────────────────────────────────────────
// Platform provides this — different impl for web vs mobile

export interface TokenStorage {
  getAccessToken: () => string | null | Promise<string | null>;
  getRefreshToken: () => string | null | Promise<string | null>;
  setTokens: (tokens: AuthTokens) => void | Promise<void>;
  clearTokens: () => void | Promise<void>;
}

// ─── API Client ───────────────────────────────────────────────────────────────

export class AtlasCoreApiClient {
  private baseURL: string;
  private tokenStorage: TokenStorage;
  private tenantSlug?: string;

  constructor(config: {
    baseURL: string;
    tokenStorage: TokenStorage;
    tenantSlug?: string;
  }) {
    this.baseURL = config.baseURL.replace(/\/$/, '');
    this.tokenStorage = config.tokenStorage;
    this.tenantSlug = config.tenantSlug;
  }

  // ─── Core Request ─────────────────────────────────────────────────────────

  private async request<T>(
    method: string,
    path: string,
    options: {
      body?: unknown;
      params?: Record<string, string | number | boolean>;
      skipAuth?: boolean;
    } = {}
  ): Promise<T> {
    const url = new URL(`${this.baseURL}${path}`);

    if (options.params) {
      Object.entries(options.params).forEach(([k, v]) => {
        url.searchParams.set(k, String(v));
      });
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.tenantSlug) {
      headers['X-Tenant-Slug'] = this.tenantSlug;
    }

    if (!options.skipAuth) {
      const token = await this.tokenStorage.getAccessToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(url.toString(), {
      method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    // Try to refresh token on 401
    if (res.status === 401 && !options.skipAuth) {
      const refreshed = await this.refreshToken();
      if (refreshed) {
        const newToken = await this.tokenStorage.getAccessToken();
        if (newToken) headers['Authorization'] = `Bearer ${newToken}`;
        const retryRes = await fetch(url.toString(), {
          method,
          headers,
          body: options.body ? JSON.stringify(options.body) : undefined,
        });
        if (!retryRes.ok) throw await this.parseError(retryRes);
        return retryRes.json() as Promise<T>;
      }
      await this.tokenStorage.clearTokens();
      throw new ApiClientError(401, 'Session expired. Please log in again.');
    }

    if (!res.ok) throw await this.parseError(res);
    if (res.status === 204) return undefined as T;
    return res.json() as Promise<T>;
  }

  private async parseError(res: Response): Promise<ApiClientError> {
    try {
      const data = await res.json();
      const msg = data?.error?.message || data?.detail || 'An error occurred';
      return new ApiClientError(res.status, msg, data?.error?.details);
    } catch {
      return new ApiClientError(res.status, `Error ${res.status}`);
    }
  }

  private async refreshToken(): Promise<boolean> {
    const refresh = await this.tokenStorage.getRefreshToken();
    if (!refresh) return false;
    try {
      const res = await fetch(`${this.baseURL}/api/v1/auth/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      });
      if (!res.ok) return false;
      const data: AuthTokens = await res.json();
      await this.tokenStorage.setTokens(data);
      return true;
    } catch {
      return false;
    }
  }

  setTenantSlug(slug: string) {
    this.tenantSlug = slug;
  }

  // ─── Auth ──────────────────────────────────────────────────────────────────

  auth = {
    login: (email: string, password: string) =>
      this.request<LoginResponse>('POST', '/api/v1/auth/login/', {
        body: { email, password }, skipAuth: true,
      }),

    verify2FA: (user_id: string, code: string) =>
      this.request<LoginResponse>('POST', '/api/v1/auth/2fa/verify-login/', {
        body: { user_id, code }, skipAuth: true,
      }),

    logout: (refresh: string) =>
      this.request<{ message: string }>('POST', '/api/v1/auth/logout/', {
        body: { refresh },
      }),

    profile: () =>
      this.request<User>('GET', '/api/v1/auth/profile/'),

    updateProfile: (data: Partial<User>) =>
      this.request<User>('PATCH', '/api/v1/auth/profile/', { body: data }),

    changePassword: (current_password: string, new_password: string, confirm_password: string) =>
      this.request<{ message: string }>('POST', '/api/v1/auth/change-password/', {
        body: { current_password, new_password, confirm_password },
      }),

    forgotPassword: (email: string) =>
      this.request<{
        success: boolean;
        message: string;
        debug?: { uid: string; token: string; reset_path: string };
      }>('POST', '/api/v1/auth/forgot-password/', { body: { email }, skipAuth: true }),

    resetPassword: (uid: string, token: string, new_password: string) =>
      this.request<{ success: boolean; message: string }>(
        'POST', '/api/v1/auth/reset-password/', { body: { uid, token, new_password }, skipAuth: true }
      ),

    setup2FA: () =>
      this.request<{ secret: string; qr_code: string; message: string }>('GET', '/api/v1/auth/2fa/setup/'),

    enable2FA: (code: string) =>
      this.request<{ message: string }>('POST', '/api/v1/auth/2fa/setup/', { body: { code } }),

    disable2FA: (code: string) =>
      this.request<{ message: string }>('POST', '/api/v1/auth/2fa/disable/', { body: { code } }),

    staffList: () =>
      this.request<{ success: boolean; count: number; results: StaffUser[] }>('GET', '/api/v1/auth/staff/'),

    inviteStaff: (data: { email: string; first_name: string; last_name: string }) =>
      this.request<{ success: boolean; data: StaffUser }>('POST', '/api/v1/auth/staff/', { body: data }),

    updateStaff: (id: string, data: { first_name?: string; last_name?: string; role?: string }) =>
      this.request<{ success: boolean; data: StaffUser }>('PATCH', `/api/v1/auth/staff/${id}/`, { body: data }),

    removeStaff: (id: string) =>
      this.request<{ success: boolean; message: string }>('DELETE', `/api/v1/auth/staff/${id}/`),
  };

  // ─── Tenants ───────────────────────────────────────────────────────────────

  tenants = {
    register: (data: {
      name: string; industry: string; owner_email: string;
      owner_name: string; phone?: string; city?: string; plan?: string; password: string;
    }) =>
      this.request<{ message: string; tenant: Partial<Tenant>; user: { id: string; email: string } }>(
        'POST', '/api/v1/tenants/register/', { body: data, skipAuth: true }
      ),

    plans: () =>
      this.request<Plan[]>('GET', '/api/v1/tenants/plans/', { skipAuth: true }),

    me: () =>
      this.request<Tenant>('GET', '/api/v1/tenants/me/'),

    updateSettings: (data: Partial<TenantSettings>) =>
      this.request<TenantSettings>('PATCH', '/api/v1/tenants/me/settings/', { body: data }),

    // Platform admin
    list: (params?: Record<string, string>) =>
      this.request<PaginatedResponse<Tenant>>('GET', '/api/v1/tenants/', { params }),

    suspend: (id: string) =>
      this.request<{ message: string }>('POST', `/api/v1/tenants/${id}/suspend/`),

    activate: (id: string) =>
      this.request<{ message: string }>('POST', `/api/v1/tenants/${id}/activate/`),
  };

  // ─── Gym Profile ───────────────────────────────────────────────────────────

  gym = {
    profile: () =>
      this.request<Record<string, unknown>>('GET', '/api/v1/gyms/profile/'),

    updateProfile: (data: Record<string, unknown>) =>
      this.request<Record<string, unknown>>('PATCH', '/api/v1/gyms/profile/', { body: data }),

    membershipPlans: () =>
      this.request<GymMembershipPlan[]>('GET', '/api/v1/gyms/plans/'),

    createMembershipPlan: (data: Partial<GymMembershipPlan>) =>
      this.request<GymMembershipPlan>('POST', '/api/v1/gyms/plans/', { body: data }),

    updateMembershipPlan: (id: string, data: Partial<GymMembershipPlan>) =>
      this.request<GymMembershipPlan>('PATCH', `/api/v1/gyms/plans/${id}/`, { body: data }),
  };

  // ─── Members ───────────────────────────────────────────────────────────────

  members = {
    list: (params?: Record<string, string | number | boolean | undefined>) =>
      this.request<PaginatedResponse<Member>>('GET', '/api/v1/members/', {
        params: params as Record<string, string | number | boolean>,
      }),

    get: (id: string) =>
      this.request<Member>('GET', `/api/v1/members/${id}/`),

    create: (data: Partial<Member>) =>
      this.request<Member>('POST', '/api/v1/members/', { body: data }),

    update: (id: string, data: Partial<Member>) =>
      this.request<Member>('PATCH', `/api/v1/members/${id}/`, { body: data }),

    freeze: (id: string, data: { start_date: string; end_date: string; reason?: string }) =>
      this.request<unknown>('POST', `/api/v1/members/${id}/freeze/`, { body: data }),

    /** Get memberships for a specific member: GET /api/v1/members/memberships/?member=<id> */
    memberships: (memberId: string, params?: Record<string, string | number | boolean>) =>
      this.request<PaginatedResponse<Membership>>('GET', '/api/v1/members/memberships/', {
        params: { member: memberId, ...(params ?? {}) },
      }),

    /** Get ALL memberships (no member filter) */
    allMemberships: (params?: Record<string, string | number | boolean>) =>
      this.request<PaginatedResponse<Membership>>('GET', '/api/v1/members/memberships/', {
        params: { page_size: 200, ...(params ?? {}) },
      }),

    createMembership: (data: Partial<Membership>) =>
      this.request<Membership>('POST', '/api/v1/members/memberships/', { body: data }),

    checkIn: (member_id: string, method?: string, branch_id?: string) =>
      this.request<AttendanceRecord>('POST', '/api/v1/members/check-in/', {
        body: { member_id, method: method || 'MANUAL', branch_id },
      }),

    checkOut: (member_id: string) =>
      this.request<AttendanceRecord>('POST', '/api/v1/members/check-out/', {
        body: { member_id },
      }),

    attendance: (params?: Record<string, string | number | boolean>) =>
      this.request<PaginatedResponse<AttendanceRecord>>('GET', '/api/v1/members/attendance/', { params }),

    /** Alias used by attendance page */
    attendanceList: (params?: Record<string, string | number | boolean>) =>
      this.request<PaginatedResponse<AttendanceRecord>>('GET', '/api/v1/members/attendance/', { params }),

    delete: (id: string) =>
      this.request<void>('DELETE', `/api/v1/members/${id}/`),

    /** Upload a profile photo for a member — returns { photo_url } */
    uploadPhoto: async (id: string, file: File): Promise<{ photo_url: string }> => {
      const url = `${this.baseURL}/api/v1/members/${id}/photo/`;
      const formData = new FormData();
      formData.append('photo', file);

      const headers: Record<string, string> = {};
      if (this.tenantSlug) headers['X-Tenant-Slug'] = this.tenantSlug;
      const token = await this.tokenStorage.getAccessToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
      // Do NOT set Content-Type — browser sets multipart/form-data with boundary automatically

      const res = await fetch(url, { method: 'POST', headers, body: formData });
      if (!res.ok) throw await this.parseError(res);
      return res.json() as Promise<{ photo_url: string }>;
    },

    /** Portal: logged-in member sees their own profile, stats, membership, attendance, invoices */
    me: () =>
      this.request<{
        success: boolean;
        member: Member;
        stats: { visits_this_month: number; total_visits: number; active_streak: number; member_since: string };
        active_membership: Membership | null;
        recent_attendance: AttendanceRecord[];
        invoices: Invoice[];
      }>('GET', '/api/v1/members/me/'),
  };

  // ─── Billing ───────────────────────────────────────────────────────────────

  billing = {
    invoices: (params?: Record<string, string | number | boolean | undefined>) =>
      this.request<PaginatedResponse<Invoice>>('GET', '/api/v1/billing/invoices/', {
        params: params as Record<string, string | number | boolean>,
      }),

    getInvoice: (id: string) =>
      this.request<Invoice>('GET', `/api/v1/billing/invoices/${id}/`),

    createInvoice: (data: Partial<Invoice>) =>
      this.request<Invoice>('POST', '/api/v1/billing/invoices/', { body: data }),

    recordPayment: (invoiceId: string, data: { amount: number; method: string; notes?: string }) =>
      this.request<unknown>('POST', `/api/v1/billing/invoices/${invoiceId}/pay/`, { body: data }),

    summary: () =>
      this.request<BillingSummary>('GET', '/api/v1/billing/summary/'),
  };

  // ─── Announcements ────────────────────────────────────────────────────────

  announcements = {
    list: () =>
      this.request<PaginatedResponse<Announcement>>('GET', '/api/v1/notifications/announcements/'),

    create: (data: { title: string; body: string; audience: string; priority: string; ends_at?: string | null }) =>
      this.request<Announcement>('POST', '/api/v1/notifications/announcements/', { body: data }),

    update: (id: string, data: Partial<Announcement>) =>
      this.request<Announcement>('PATCH', `/api/v1/notifications/announcements/${id}/`, { body: data }),

    delete: (id: string) =>
      this.request<void>('DELETE', `/api/v1/notifications/announcements/${id}/`),
  };

  // ─── Notifications ─────────────────────────────────────────────────────────

  notifications = {
    list: () =>
      this.request<PaginatedResponse<Notification>>('GET', '/api/v1/notifications/'),

    markAllRead: () =>
      this.request<{ message: string }>('POST', '/api/v1/notifications/mark-all-read/'),

    markRead: (id: string) =>
      this.request<{ message: string }>('POST', `/api/v1/notifications/${id}/read/`),
  };

  // ─── Reports ───────────────────────────────────────────────────────────────

  reports = {
    summary: () =>
      this.request<{ success: boolean; data: DashboardSummary }>('GET', '/api/v1/reports/summary/'),

    revenue: () =>
      this.request<{ success: boolean; data: { month: string; revenue: number; count: number }[] }>('GET', '/api/v1/reports/revenue/'),

    attendance: () =>
      this.request<{ success: boolean; data: { date: string; count: number }[] }>('GET', '/api/v1/reports/attendance/'),

    retention: () =>
      this.request<{ success: boolean; data: { status: string; count: number }[] }>('GET', '/api/v1/reports/retention/'),
  };

  // ─── Platform Analytics (Platform-Admin only) ──────────────────────────────

  platform = {
    analytics: () =>
      this.request<Record<string, unknown>>('GET', '/api/v1/platform/analytics/'),

    tenants: (params?: Record<string, string>) =>
      this.request<Record<string, unknown>>('GET', '/api/v1/platform/tenants/', { params }),
  };

  // ─── Device Sessions ───────────────────────────────────────────────────────

  sessions = {
    list: () =>
      this.request<{ success: boolean; data: { id: string; device_type: string; device_name: string; browser: string;
                     os: string; created_at: string; last_active_at: string; is_current: boolean }[] }>(
        'GET', '/api/v1/auth/sessions/'
      ).then(r => r.data ?? []),

    revoke: (sessionId: string) =>
      this.request<{ message: string }>('POST', `/api/v1/auth/sessions/${sessionId}/revoke/`),

    revokeAll: () =>
      this.request<{ message: string }>('POST', '/api/v1/auth/sessions/revoke-all/'),
  };

  // ─── Training Sessions ─────────────────────────────────────────────────────

  trainingSessions = {
    list: (params?: Record<string, string | number>) =>
      this.request<PaginatedResponse<TrainingSession>>('GET', '/api/v1/sessions/', { params }),

    get: (id: string) =>
      this.request<TrainingSession>('GET', `/api/v1/sessions/${id}/`),

    create: (data: Partial<TrainingSession> & { member_ids?: string[] }) =>
      this.request<TrainingSession>('POST', '/api/v1/sessions/', { body: data }),

    update: (id: string, data: Partial<TrainingSession> & { member_ids?: string[] }) =>
      this.request<TrainingSession>('PATCH', `/api/v1/sessions/${id}/`, { body: data }),

    complete: (id: string) =>
      this.request<TrainingSession>('POST', `/api/v1/sessions/${id}/complete/`),

    cancel: (id: string) =>
      this.request<TrainingSession>('POST', `/api/v1/sessions/${id}/cancel/`),

    delete: (id: string) =>
      this.request<void>('DELETE', `/api/v1/sessions/${id}/`),

    assignments: (params?: { trainer?: string }) =>
      this.request<TrainerMemberAssignment[]>('GET', '/api/v1/sessions/assignments/', { params }),

    assign: (data: { trainer: string; member: string; notes?: string }) =>
      this.request<TrainerMemberAssignment>('POST', '/api/v1/sessions/assignments/', { body: data }),

    removeAssignment: (id: string) =>
      this.request<void>('DELETE', `/api/v1/sessions/assignments/${id}/`),
  };

  // ─── Gym Classes & Bookings ────────────────────────────────────────────────

  gymClasses = {
    // Class definitions
    list: () =>
      this.request<GymClass[]>('GET', '/api/v1/classes/'),

    create: (data: Partial<GymClass>) =>
      this.request<GymClass>('POST', '/api/v1/classes/', { body: data }),

    update: (id: string, data: Partial<GymClass>) =>
      this.request<GymClass>('PATCH', `/api/v1/classes/${id}/`, { body: data }),

    delete: (id: string) =>
      this.request<void>('DELETE', `/api/v1/classes/${id}/`),

    // Schedules (specific occurrences)
    schedules: (params?: Record<string, string>) =>
      this.request<PaginatedResponse<ClassSchedule>>('GET', '/api/v1/classes/schedules/', { params }),

    createSchedule: (data: Partial<ClassSchedule>) =>
      this.request<ClassSchedule>('POST', '/api/v1/classes/schedules/', { body: data }),

    updateSchedule: (id: string, data: Partial<ClassSchedule>) =>
      this.request<ClassSchedule>('PATCH', `/api/v1/classes/schedules/${id}/`, { body: data }),

    completeSchedule: (id: string) =>
      this.request<ClassSchedule>('POST', `/api/v1/classes/schedules/${id}/complete/`),

    cancelSchedule: (id: string) =>
      this.request<ClassSchedule>('POST', `/api/v1/classes/schedules/${id}/cancel/`),

    // Bookings
    bookings: (params?: Record<string, string>) =>
      this.request<PaginatedResponse<ClassBooking>>('GET', '/api/v1/classes/bookings/', { params }),

    createBooking: (data: { schedule: string; member?: string }) =>
      this.request<ClassBooking>('POST', '/api/v1/classes/bookings/', { body: data }),

    updateBooking: (id: string, data: { status: string }) =>
      this.request<ClassBooking>('PATCH', `/api/v1/classes/bookings/${id}/`, { body: data }),

    myBookings: (params?: Record<string, string>) =>
      this.request<PaginatedResponse<ClassBooking>>('GET', '/api/v1/classes/my-bookings/', { params }),
  };

  // ─── Fitness Measurements ──────────────────────────────────────────────────

  fitness = {
    memberMeasurements: (memberId: string, params?: Record<string, string | number>) =>
      this.request<PaginatedResponse<FitnessMeasurement>>(
        'GET', `/api/v1/fitness/members/${memberId}/`, { params }
      ),

    addMeasurement: (memberId: string, data: Partial<FitnessMeasurement>) =>
      this.request<FitnessMeasurement>('POST', `/api/v1/fitness/members/${memberId}/`, { body: data }),

    updateMeasurement: (id: string, data: Partial<FitnessMeasurement>) =>
      this.request<FitnessMeasurement>('PATCH', `/api/v1/fitness/${id}/`, { body: data }),

    deleteMeasurement: (id: string) =>
      this.request<void>('DELETE', `/api/v1/fitness/${id}/`),

    myMeasurements: () =>
      this.request<PaginatedResponse<FitnessMeasurement>>('GET', '/api/v1/fitness/me/'),
  };

  // ─── Contracts ─────────────────────────────────────────────────────────────

  contracts = {
    templates: () =>
      this.request<ContractTemplate[]>('GET', '/api/v1/contracts/templates/'),

    createTemplate: (data: Partial<ContractTemplate>) =>
      this.request<ContractTemplate>('POST', '/api/v1/contracts/templates/', { body: data }),

    updateTemplate: (id: string, data: Partial<ContractTemplate>) =>
      this.request<ContractTemplate>('PATCH', `/api/v1/contracts/templates/${id}/`, { body: data }),

    deleteTemplate: (id: string) =>
      this.request<void>('DELETE', `/api/v1/contracts/templates/${id}/`),

    list: (params?: { member?: string; status?: string }) =>
      this.request<PaginatedResponse<MemberContract>>('GET', '/api/v1/contracts/', { params }),

    issue: (data: { template: string; member: string; membership?: string; expires_at?: string }) =>
      this.request<MemberContract>('POST', '/api/v1/contracts/', { body: data }),

    get: (id: string) =>
      this.request<MemberContract>('GET', `/api/v1/contracts/${id}/`),

    sign: (id: string, signature: string) =>
      this.request<MemberContract>('POST', `/api/v1/contracts/${id}/sign/`, { body: { signature } }),

    revoke: (id: string) =>
      this.request<void>('DELETE', `/api/v1/contracts/${id}/`),
  };

  // ─── POS ───────────────────────────────────────────────────────────────────

  pos = {
    categories: () =>
      this.request<ProductCategory[]>('GET', '/api/v1/pos/categories/'),

    createCategory: (data: Partial<ProductCategory>) =>
      this.request<ProductCategory>('POST', '/api/v1/pos/categories/', { body: data }),

    products: (params?: Record<string, string | number | boolean>) =>
      this.request<PaginatedResponse<Product>>('GET', '/api/v1/pos/products/', { params }),

    createProduct: (data: Partial<Product>) =>
      this.request<Product>('POST', '/api/v1/pos/products/', { body: data }),

    updateProduct: (id: string, data: Partial<Product>) =>
      this.request<Product>('PATCH', `/api/v1/pos/products/${id}/`, { body: data }),

    deleteProduct: (id: string) =>
      this.request<void>('DELETE', `/api/v1/pos/products/${id}/`),

    sales: (params?: Record<string, string>) =>
      this.request<PaginatedResponse<Sale>>('GET', '/api/v1/pos/sales/', { params }),

    createSale: (data: {
      member?: string;
      items: { product: string; quantity: number }[];
      discount?: number;
      payment_method?: string;
      notes?: string;
    }) => this.request<Sale>('POST', '/api/v1/pos/sales/', { body: data }),

    getSale: (id: string) =>
      this.request<Sale>('GET', `/api/v1/pos/sales/${id}/`),

    summary: () =>
      this.request<PosSummary>('GET', '/api/v1/pos/summary/'),
  };

  // ─── Coupons ─────────────────────────────────────────────────────────────────

  coupons = {
    list: (params?: Record<string, string>) =>
      this.request<PaginatedResponse<Coupon>>('GET', '/api/v1/billing/coupons/', { params }),

    create: (data: Partial<Coupon>) =>
      this.request<Coupon>('POST', '/api/v1/billing/coupons/', { body: data }),

    update: (id: string, data: Partial<Coupon>) =>
      this.request<Coupon>('PATCH', `/api/v1/billing/coupons/${id}/`, { body: data }),

    delete: (id: string) =>
      this.request<void>('DELETE', `/api/v1/billing/coupons/${id}/`),

    validate: (code: string, orderTotal: number) =>
      this.request<CouponValidationResult>('POST', '/api/v1/billing/coupons/validate/', {
        body: { code, order_total: orderTotal },
      }),
  };

  // ─── Chat ───────────────────────────────────────────────────────────────────
  chat = {
    /** List all rooms the current user is a member of */
    listRooms: () =>
      this.request<ChatRoom[]>('GET', '/api/v1/chat/rooms/'),

    /** Get a single room */
    getRoom: (id: string) =>
      this.request<ChatRoom>('GET', `/api/v1/chat/rooms/${id}/`),

    /** Create a new group room */
    createRoom: (data: { name: string; room_type: 'GROUP' | 'DIRECT' | 'SUPPORT'; member_ids?: string[] }) =>
      this.request<ChatRoom>('POST', '/api/v1/chat/rooms/', { body: data }),

    /** Get or create a direct message room with a user */
    directRoom: (userId: string) =>
      this.request<ChatRoom>('POST', '/api/v1/chat/rooms/direct/', { body: { user_id: userId } }),

    /** Mark all messages in a room as read */
    markRead: (roomId: string) =>
      this.request<{ status: string }>('POST', `/api/v1/chat/rooms/${roomId}/mark_read/`),

    /** Add a member to a room */
    addMember: (roomId: string, userId: string) =>
      this.request<{ status: string }>('POST', `/api/v1/chat/rooms/${roomId}/add_member/`, {
        body: { user_id: userId },
      }),

    /** List messages in a room (REST history) */
    listMessages: (roomId: string) =>
      this.request<ChatMessage[]>('GET', '/api/v1/chat/messages/', {
        params: { room: roomId },
      }),
  };
}

// ─── Error Class ──────────────────────────────────────────────────────────────

export class ApiClientError extends Error {
  status: number;
  details?: Record<string, unknown>;

  constructor(status: number, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details;
  }
}
