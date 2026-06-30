'use client';

import { ThemeProvider as NextThemesProvider } from 'next-themes';
import { type ThemeProviderProps } from 'next-themes';
import { useEffect } from 'react';
import { useTenantStore } from '@/stores/tenant.store';

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  const { tenant } = useTenantStore();

  // Re-apply tenant CSS vars whenever tenant settings change
  useEffect(() => {
    if (tenant?.settings) {
      useTenantStore.getState().applyTheme(tenant.settings);
    }
  }, [tenant?.settings]);

  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange={false}
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
