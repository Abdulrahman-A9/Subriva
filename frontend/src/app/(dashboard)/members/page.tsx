'use client';

import { useState, useDeferredValue } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Search, Plus, UserCheck, UserX } from 'lucide-react';
import { cn, getInitials } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { MOCK_MEMBERS } from '@/lib/mock-data';
import type { Member } from '@atlascore/shared';

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  ACTIVE:    { label: 'نشط',     className: 'bg-success/10 text-success' },
  INACTIVE:  { label: 'غير نشط', className: 'bg-muted text-muted-foreground' },
  FROZEN:    { label: 'مجمّد',   className: 'bg-warning/10 text-warning' },
  SUSPENDED: { label: 'موقوف',   className: 'bg-destructive/10 text-destructive' },
};

export default function MembersPage() {
  const { isGuest } = useAuthStore();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['members', page, deferredSearch],
    queryFn: () => {
      if (isGuest) {
        const filtered = deferredSearch
          ? MOCK_MEMBERS.filter((m) =>
              m.full_name.includes(deferredSearch) || m.member_number.includes(deferredSearch)
            )
          : MOCK_MEMBERS;
        return Promise.resolve({
          results: filtered,
          pagination: { count: filtered.length, total_pages: 1, current_page: 1, next: null, previous: null },
        });
      }
      return apiClient.members.list({ page, search: deferredSearch || undefined });
    },
    placeholderData: (prev) => prev,
  });

  const members: Member[] = data?.results ?? [];
  const total = data?.pagination?.count ?? 0;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">الأعضاء</h1>
          <p className="text-sm text-muted-foreground">{total} عضو مسجّل</p>
        </div>
        <Link
          href="/members/new"
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all"
        >
          <Plus size={16} />
          إضافة عضو
        </Link>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="ابحث بالاسم أو رقم العضو..."
          className="w-full rounded-lg border border-border bg-background py-2.5 pr-9 pl-4 text-sm text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:border-transparent outline-none"
        />
      </div>

      {/* Table — dimmed while deferred search is in-flight */}
      <div className={cn('rounded-xl border border-border bg-card overflow-hidden transition-opacity duration-150', search !== deferredSearch ? 'opacity-60' : 'opacity-100')}>
        {isLoading ? (
          <div className="p-10 flex justify-center">
            <div className="h-7 w-7 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          </div>
        ) : members.length === 0 ? (
          <div className="p-10 text-center text-muted-foreground text-sm">
            لا يوجد أعضاء حالياً
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">العضو</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">رقم العضوية</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">الهاتف</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">الحالة</th>
                <th className="py-3 px-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {members.map((m) => {
                const status = STATUS_MAP[m.status] ?? { label: m.status, className: '' };
                return (
                  <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                          {getInitials(m.full_name)}
                        </div>
                        <span className="font-medium text-foreground">{m.full_name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground font-mono text-xs">{m.member_number}</td>
                    <td className="py-3 px-4 text-muted-foreground hidden md:table-cell" dir="ltr">{m.phone ?? '—'}</td>
                    <td className="py-3 px-4">
                      <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', status.className)}>
                        {status.label}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-left">
                      <Link
                        href={`/members/${m.id}`}
                        className="text-xs text-primary hover:underline"
                      >
                        عرض
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {total > 20 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>صفحة {page} من {Math.ceil(total / 20)}</span>
          <div className="flex gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >السابق</button>
            <button
              disabled={page >= Math.ceil(total / 20)}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >التالي</button>
          </div>
        </div>
      )}
    </div>
  );
}
