import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, AuthTokens } from '@atlascore/shared';
import { apiClient, webTokenStorage } from '@/lib/api';

const GUEST_USER: User = {
  id: 'guest',
  email: 'guest@demo.atlascore.io',
  first_name: 'ضيف',
  last_name: 'تجريبي',
  full_name: 'ضيف تجريبي',
  role: 'TENANT_ADMIN',
  is_verified: true,
  is_2fa_enabled: false,
  preferences: {},
  created_at: new Date().toISOString(),
};

const GUEST_PLATFORM_ADMIN: User = {
  id: 'platform-admin',
  email: 'admin@atlascore.io',
  first_name: 'سعاد',
  last_name: 'الحارثي',
  full_name: 'سعاد الحارثي',
  role: 'PLATFORM_ADMIN',
  is_verified: true,
  is_2fa_enabled: false,
  preferences: {},
  created_at: new Date().toISOString(),
};

const GUEST_STAFF_USER: User = {
  id: 'staff-guest',
  email: 'trainer@demo.atlascore.io',
  first_name: 'عمر',
  last_name: 'الفيصل',
  full_name: 'عمر الفيصل',
  role: 'TENANT_STAFF',
  is_verified: true,
  is_2fa_enabled: false,
  preferences: { staff_role: 'TRAINER', staff_speciality: 'كمال الأجسام' },
  created_at: new Date().toISOString(),
};

const GUEST_MEMBER_USER: User = {
  id: 'm1',
  email: 'member@demo.atlascore.io',
  first_name: 'محمد',
  last_name: 'العتيبي',
  full_name: 'محمد العتيبي',
  role: 'TENANT_MEMBER',
  is_verified: true,
  is_2fa_enabled: false,
  preferences: { member_id: 'm1' },
  created_at: new Date().toISOString(),
};

const GUEST_TOKENS: AuthTokens = { access: 'GUEST_ACCESS', refresh: 'GUEST_REFRESH' };

interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  isLoading: boolean;

  login: (email: string, password: string) => Promise<
    | { requires2FA: false }
    | { requires2FA: true; userId: string }
  >;
  loginAsGuest: () => void;
  loginAsPlatformAdmin: () => void;
  loginAsStaff: () => void;
  loginAsMember: () => void;
  verify2FA: (userId: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchProfile: () => Promise<void>;
  setTokensAndUser: (tokens: AuthTokens, user: User) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      tokens: null,
      isAuthenticated: false,
      isGuest: false,
      isLoading: false,

      loginAsGuest: () => {
        set({ user: GUEST_USER, tokens: GUEST_TOKENS, isAuthenticated: true, isGuest: true });
      },

      loginAsPlatformAdmin: () => {
        set({ user: GUEST_PLATFORM_ADMIN, tokens: GUEST_TOKENS, isAuthenticated: true, isGuest: true });
      },

      loginAsStaff: () => {
        set({ user: GUEST_STAFF_USER, tokens: GUEST_TOKENS, isAuthenticated: true, isGuest: true });
      },

      loginAsMember: () => {
        set({ user: GUEST_MEMBER_USER, tokens: GUEST_TOKENS, isAuthenticated: true, isGuest: true });
      },

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const res = await apiClient.auth.login(email, password);

          if (res.requires_2fa && res.user_id) {
            set({ isLoading: false });
            return { requires2FA: true, userId: res.user_id };
          }

          if (res.tokens && res.user) {
            await webTokenStorage.setTokens(res.tokens);
            set({ tokens: res.tokens, isLoading: false });
            await get().fetchProfile();
          }
          return { requires2FA: false };
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      verify2FA: async (userId, code) => {
        set({ isLoading: true });
        try {
          const res = await apiClient.auth.verify2FA(userId, code);
          if (res.tokens) {
            await webTokenStorage.setTokens(res.tokens);
            set({ tokens: res.tokens });
            await get().fetchProfile();
          }
        } finally {
          set({ isLoading: false });
        }
      },

      logout: async () => {
        const { isGuest } = get() as AuthState;
        if (!isGuest) {
          const refresh = await webTokenStorage.getRefreshToken();
          if (refresh) {
            try { await apiClient.auth.logout(refresh); } catch {}
          }
          await webTokenStorage.clearTokens();
        }
        set({ user: null, tokens: null, isAuthenticated: false, isGuest: false });
      },

      fetchProfile: async () => {
        try {
          const user = await apiClient.auth.profile();
          set({ user, isAuthenticated: true });
        } catch {
          set({ user: null, isAuthenticated: false });
        }
      },

      setTokensAndUser: (tokens, user) => {
        webTokenStorage.setTokens(tokens);
        set({ tokens, user, isAuthenticated: true });
      },
    }),
    {
      name: 'atlas-auth',
      partialize: (state) => ({
        tokens: state.tokens,
        isGuest: state.isGuest,
        // persist user + auth state for guest mode (no API on reload)
        user:            state.isGuest ? state.user : null,
        isAuthenticated: state.isGuest ? state.isAuthenticated : false,
      }),
    }
  )
);
