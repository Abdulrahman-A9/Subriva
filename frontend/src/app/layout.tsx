import type { Metadata } from 'next';
import { ThemeProvider } from '@/providers/theme-provider';
import { QueryProvider } from '@/providers/query-provider';
import { ToasterClient } from '@/components/toaster-client';
import '@/app/globals.css';

export const metadata: Metadata = {
  title: {
    default: 'SUBRIVE — منصة إدارة الأندية الرياضية',
    template: '%s | SUBRIVE',
  },
  description: 'منصة SaaS متكاملة لإدارة الأندية الرياضية — الأعضاء، الحضور، الفواتير، والتدريب في مكان واحد.',
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Kufi+Arabic:wght@300;400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-background font-sans antialiased">
        <QueryProvider>
          <ThemeProvider>
            {children}
            <ToasterClient />
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

