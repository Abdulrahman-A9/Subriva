'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { MOCK_MEMBERS } from '@/lib/mock-data';
import type { Member } from '@atlascore/shared';

const STATUS_LABEL: Record<string, string> = { ACTIVE: 'نشط', INACTIVE: 'غير نشط', SUSPENDED: 'موقوف' };
const STATUS_COLOR: Record<string, string> = {
  ACTIVE: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400',
  INACTIVE: 'bg-gray-100 dark:bg-gray-800 text-gray-500',
  SUSPENDED: 'bg-red-100 dark:bg-red-900/40 text-red-600',
};

export default function StaffMembers() {
  const { isGuest } = useAuthStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['staff-members-list', search, statusFilter],
    queryFn: () => apiClient.members.list({
      ...(search       ? { search }            : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      page_size: 100,
    }),
    staleTime: 30_000,
    enabled: !isGuest,
  });

  const members: Member[] = isGuest
    ? (MOCK_MEMBERS as unknown as Member[]).filter(m => {
        if (statusFilter && m.status !== statusFilter) return false;
        if (search) {
          const q = search.toLowerCase();
          return m.full_name.toLowerCase().includes(q) || (m.phone ?? '').includes(q) || (m.email ?? '').toLowerCase().includes(q);
        }
        return true;
      })
    : (data?.results ?? []);

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
          <Users size={20} className="text-blue-500" />
          الأعضاء
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">عرض قائمة الأعضاء · للقراءة فقط</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            dir="rtl"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو الهاتف..."
            className="w-full rounded-xl border border-border bg-background pe-9 px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-2">
          {[null, 'ACTIVE', 'INACTIVE', 'SUSPENDED'].map(s => (
            <button key={String(s)} onClick={() => setStatusFilter(s)}
              className={cn(
                'px-3 py-2 rounded-xl text-xs font-medium transition-colors border',
                statusFilter === s
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-card border-border text-muted-foreground hover:bg-muted',
              )}>
              {s === null ? 'الكل' : STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-border bg-card overflow-hidden"
      >
        <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 px-5 py-3 text-xs font-medium text-muted-foreground border-b border-border bg-muted/30">
          <span>العضو</span><span>الهاتف</span><span>الاشتراك</span><span>الحالة</span>
        </div>
        <div className="divide-y divide-border">
          {isLoading && <p className="py-10 text-center text-muted-foreground text-sm">جاري التحميل...</p>}
          {!isLoading && members.length === 0 && (
            <p className="py-10 text-center text-muted-foreground text-sm">لا توجد نتائج</p>
          )}
          {members.map((m, i) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
              className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_1fr] gap-2 md:gap-4 px-5 py-3 items-center hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-xs font-bold text-blue-600 shrink-0">
                  {m.full_name[0]}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{m.full_name}</p>
                  <p className="text-xs text-muted-foreground">{m.email}</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{m.phone ?? '—'}</p>
              <p className="text-sm text-muted-foreground">{m.active_membership?.plan ?? '—'}</p>
              <span className={cn('inline-flex w-fit px-2.5 py-0.5 rounded-full text-[11px] font-medium', STATUS_COLOR[m.status])}>
                {STATUS_LABEL[m.status]}
              </span>
            </motion.div>
          ))}
        </div>
      </motion.div>

      <p className="text-xs text-muted-foreground">{members.length} عضو</p>
    </div>
  );
}

