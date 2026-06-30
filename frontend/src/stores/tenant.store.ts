import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Tenant, TenantSettings } from '@atlascore/shared';
import { apiClient } from '@/lib/api';
import { hexToHsl } from '@/lib/utils';
import { useAuthStore } from './auth.store';

const GUEST_TENANT: Tenant = {
  id: 'guest-tenant',
  name: 'نادي الفجر الرياضي',
  slug: 'demo',
  industry: 'GYM',
  owner_email: 'guest@demo.atlascore.io',
  owner_name: 'ضيف تجريبي',
  phone: '+966 50 000 0000',
  city: 'الرياض',
  country: 'SA',
  timezone: 'Asia/Riyadh',
  status: 'TRIAL',
  trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString(),
  plan_name: 'باقة احترافية',
  settings: {
    color_primary: '#6366f1',
    color_secondary: '#8b5cf6',
    color_accent: '#06b6d4',
    dark_mode_default: false,
    language: 'ar',
    currency: 'SAR',
    timezone: 'Asia/Riyadh',
  },
  created_at: new Date().toISOString(),
};

interface TenantState {
  tenant: Tenant | null;
  isLoading: boolean;
  fetchTenant: () => Promise<void>;
  applyTheme: (settings: TenantSettings) => void;
  clearTenant: () => void;
}

export const useTenantStore = create<TenantState>()(
  persist(
    (set, get) => ({
      tenant: null,
      isLoading: false,

      fetchTenant: async () => {
        const { isGuest } = useAuthStore.getState();
        if (isGuest) {
          set({ tenant: GUEST_TENANT });
          return;
        }
        set({ isLoading: true });
        try {
          const tenant = await apiClient.tenants.me();
          set({ tenant });
          if (tenant.settings) get().applyTheme(tenant.settings);
        } catch {
          // Platform admin — no tenant
        } finally {
          set({ isLoading: false });
        }
      },

      // Inject tenant brand colors as CSS variables on <html>
      applyTheme: (settings: TenantSettings) => {
        const root = document.documentElement;
        if (settings.color_primary)   root.style.setProperty('--primary',   hexToHsl(settings.color_primary));
        if (settings.color_secondary) root.style.setProperty('--secondary', hexToHsl(settings.color_secondary));
        if (settings.color_accent)    root.style.setProperty('--accent',    hexToHsl(settings.color_accent));
      },

      clearTenant: () => set({ tenant: null }),
    }),
    {
      name: 'atlas-tenant',
      partialize: (state) => ({ tenant: state.tenant }),
    }
  )
);
