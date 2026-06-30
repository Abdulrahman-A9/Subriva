import type { UserRole } from '@atlascore/shared';

// ─── Permission Definitions ───────────────────────────────────────────────────

export type Permission =
  | 'members.view'
  | 'members.create'
  | 'members.edit'
  | 'members.delete'
  | 'billing.view'
  | 'billing.create'
  | 'attendance.view'
  | 'attendance.checkin'
  | 'staff.view'
  | 'staff.manage'
  | 'reports.view'
  | 'settings.view'
  | 'settings.edit'
  | 'subscriptions.view'
  | 'subscriptions.manage'
  | 'portal.view'
  | 'platform.manage';

const ROLE_PERMISSIONS: Record<UserRole, Permission[] | 'ALL'> = {
  PLATFORM_ADMIN: 'ALL',

  TENANT_ADMIN: [
    'members.view', 'members.create', 'members.edit', 'members.delete',
    'billing.view', 'billing.create',
    'attendance.view', 'attendance.checkin',
    'staff.view', 'staff.manage',
    'reports.view',
    'settings.view', 'settings.edit',
    'subscriptions.view', 'subscriptions.manage',
  ],

  TENANT_STAFF: [
    'members.view',
    'attendance.view', 'attendance.checkin',
    'billing.view',
    'subscriptions.view',
  ],

  TENANT_MEMBER: [
    'portal.view',
  ],
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function can(role: UserRole | undefined, permission: Permission): boolean {
  if (!role) return false;
  const perms = ROLE_PERMISSIONS[role];
  if (perms === 'ALL') return true;
  return perms.includes(permission);
}

export function canAny(role: UserRole | undefined, permissions: Permission[]): boolean {
  return permissions.some(p => can(role, p));
}

/** Returns the home route for each role */
export function getDashboardRoute(role: UserRole | undefined): string {
  switch (role) {
    case 'PLATFORM_ADMIN': return '/platform';
    case 'TENANT_ADMIN':   return '/dashboard';
    case 'TENANT_STAFF':   return '/staff';
    case 'TENANT_MEMBER':  return '/portal';
    default:               return '/login';
  }
}

// ─── Labels ───────────────────────────────────────────────────────────────────

export const ROLE_LABEL: Record<UserRole, string> = {
  PLATFORM_ADMIN: 'مدير المنصة',
  TENANT_ADMIN:   'مدير النادي',
  TENANT_STAFF:   'موظف / مدرب',
  TENANT_MEMBER:  'عضو النادي',
};

export const ROLE_COLOR: Record<UserRole, string> = {
  PLATFORM_ADMIN: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  TENANT_ADMIN:   'bg-primary/10 text-primary',
  TENANT_STAFF:   'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  TENANT_MEMBER:  'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
};

export const STAFF_ROLE_LABEL: Record<string, string> = {
  TRAINER:      'مدرب',
  CASHIER:      'كاشير',
  RECEPTIONIST: 'موظف استقبال',
  ADMIN:        'مدير',
};
