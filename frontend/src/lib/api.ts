// Web token storage — uses localStorage (client-side only)
// Also sets a minimal cookie for Next.js middleware route protection

import { AtlasCoreApiClient, type TokenStorage } from '@atlascore/shared';

const COOKIE_NAME = 'atlas_auth';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function setCookie(value: string, maxAge: number) {
  if (typeof document === 'undefined') return;
  document.cookie = `${COOKIE_NAME}=${value}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

function clearCookie() {
  if (typeof document === 'undefined') return;
  document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

const webTokenStorage: TokenStorage = {
  getAccessToken: () => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('atlas_access');
  },
  getRefreshToken: () => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('atlas_refresh');
  },
  setTokens: ({ access, refresh }) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('atlas_access', access);
    localStorage.setItem('atlas_refresh', refresh);
    setCookie('1', COOKIE_MAX_AGE);
  },
  clearTokens: () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('atlas_access');
    localStorage.removeItem('atlas_refresh');
    clearCookie();
  },
};

export const apiClient = new AtlasCoreApiClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  tokenStorage: webTokenStorage,
});

export { webTokenStorage };
