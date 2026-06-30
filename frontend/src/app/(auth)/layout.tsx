'use client';

import type { ReactNode } from 'react';
import { MarketingHeader } from '@/components/marketing/header';
import { MarketingFooter } from '@/components/marketing/footer';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden bg-background">
      {/* Background orbs */}
      <div className="orb orb-primary w-[600px] h-[600px] -top-64 -right-64 opacity-20 pointer-events-none" />
      <div className="orb orb-accent   w-[400px] h-[400px] -bottom-32 -left-32  opacity-15 pointer-events-none" />

      <MarketingHeader />

      {/* Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center py-20 px-4">
        <div className="w-full max-w-md">
          {children}
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
