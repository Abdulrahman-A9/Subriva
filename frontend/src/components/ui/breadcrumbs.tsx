'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

const SEGMENT_LABELS: Record<string, string> = {
  dashboard:     'لوحة التحكم',
  members:       'الأعضاء',
  attendance:    'الحضور',
  billing:       'الفواتير',
  subscriptions: 'الاشتراكات',
  reports:       'التقارير',
  staff:         'الموظفون',
  team:          'الموظفون',
  sessions:      'الجلسات التدريبية',
  announcements: 'الإعلانات',
  settings:      'الإعدادات',
  security:      'الأمان',
  new:           'جديد',
  analytics:     'التحليلات',
};

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length <= 1) return null;

  const crumbs = segments.map((seg, idx) => {
    const href = '/' + segments.slice(0, idx + 1).join('/');
    const label = SEGMENT_LABELS[seg] ?? (seg.startsWith('m') ? 'تفاصيل العضو' : seg);
    const isLast = idx === segments.length - 1;
    return { href, label, isLast };
  });

  return (
    <nav className="flex items-center gap-1 text-xs text-muted-foreground mb-4" aria-label="breadcrumb">
      {crumbs.map((c, i) => (
        <span key={c.href} className="flex items-center gap-1">
          {i > 0 && <ChevronLeft size={12} className="text-muted-foreground/50" />}
          {c.isLast ? (
            <span className="text-foreground font-medium">{c.label}</span>
          ) : (
            <Link href={c.href} className="hover:text-foreground transition-colors">
              {c.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
