'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, Search, MoreVertical, ExternalLink, Pause, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { MOCK_TENANTS, MOCK_PLATFORM_STATS } from '@/lib/mock-data';

const STATUS_COLOR: Record<string, string> = {
  ACTIVE:    'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400',
  TRIAL:     'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400',
  SUSPENDED: 'bg-red-100 dark:bg-red-900/40 text-red-600',
};
const STATUS_LABEL: Record<string, string> = { ACTIVE: 'نشط', TRIAL: 'تجريبي', SUSPENDED: 'موقوف' };

export default function PlatformTenants() {
  const { isGuest } = useAuthStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const qc = useQueryClient();

  const queryParams: Record<string, string> = {};
  if (search)       queryParams.search = search;
  if (statusFilter) queryParams.status = statusFilter;

  const { data: tenantsData, isLoading } = useQuery({
    queryKey: ['platform-tenants', search, statusFilter],
    queryFn:  () => apiClient.platform.tenants({ ...queryParams, page_size: '100' }),
    staleTime: 30_000,
    enabled: !isGuest,
  });

  type TenantItem = Record<string, unknown>;
  const tenants: TenantItem[] = isGuest
    ? (MOCK_TENANTS as unknown as TenantItem[]).filter(t => {
        if (statusFilter && t.status !== statusFilter) return false;
        if (search) {
          const q = search.toLowerCase();
          return (
            (t.name as string).toLowerCase().includes(q) ||
            (t.city as string ?? '').toLowerCase().includes(q)
          );
        }
        return true;
      })
    : ((tenantsData as { results?: TenantItem[] } | undefined)?.results ?? []);

  const suspendMutation = useMutation({
    mutationFn: (id: string) => apiClient.tenants.suspend(id),
    onSuccess: () => {
      toast.success('تم إيقاف النادي');
      qc.invalidateQueries({ queryKey: ['platform-tenants'] });
      setOpenMenu(null);
    },
    onError: (err: Error) => toast.error(err.message || 'تعذر إيقاف النادي'),
  });

  const activateMutation = useMutation({
    mutationFn: (id: string) => apiClient.tenants.activate(id),
    onSuccess: () => {
      toast.success('تم تفعيل النادي');
      qc.invalidateQueries({ queryKey: ['platform-tenants'] });
      setOpenMenu(null);
    },
    onError: (err: Error) => toast.error(err.message || 'تعذر تفعيل النادي'),
  });

  const handleAction = (action: string, t: TenantItem) => {
    setOpenMenu(null);
    if (isGuest) { toast.info(`${action}: ${t.name as string}`, { description: 'في وضع العرض التجريبي' }); return; }
    const id = t.id as string;
    if (action === 'إيقاف') suspendMutation.mutate(id);
    else activateMutation.mutate(id);
  };

  const totalTenants  = isGuest ? MOCK_PLATFORM_STATS.total_tenants  : tenants.length;
  const activeTenants = isGuest ? MOCK_PLATFORM_STATS.active_tenants : tenants.filter(t => t.status === 'ACTIVE').length;

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Building2 size={20} className="text-amber-500" />
            إدارة الأندية
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {totalTenants} نادي مسجل · {activeTenants} نشط
          </p>
        </div>
        <button
          onClick={() => toast.info('إضافة نادي جديد', { description: 'في وضع العرض التجريبي' })}
          className="flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2 text-sm font-medium text-white transition-colors shadow-sm"
        >
          + إضافة نادي
        </button>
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
            placeholder="بحث بالاسم أو المدينة..."
            className="w-full rounded-xl border border-border bg-background pe-9 px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {[null, 'ACTIVE', 'TRIAL', 'SUSPENDED'].map(s => (
            <button key={String(s)} onClick={() => setStatusFilter(s)}
              className={cn(
                'px-3 py-2 rounded-xl text-xs font-medium transition-colors border',
                statusFilter === s
                  ? 'bg-amber-500 text-white border-amber-500'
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
        <div className="hidden lg:grid grid-cols-[2.5fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 text-xs font-medium text-muted-foreground border-b border-border bg-muted/30">
          <span>النادي</span><span>الباقة</span><span>الصناعة</span><span>الحالة</span><span />
        </div>
        <div className="divide-y divide-border">
          {isLoading && <p className="py-10 text-center text-muted-foreground text-sm">جاري التحميل...</p>}
          {!isLoading && tenants.length === 0 && (
            <p className="py-12 text-center text-muted-foreground text-sm">لا توجد نتائج</p>
          )}
          {tenants.map((t, i) => {
            const name    = t.name     as string ?? '—';
            const city    = t.city     as string ?? '';
            const plan    = (t.plan_name ?? (t as Record<string, unknown>).plan) as string ?? '—';
            const industry = t.industry as string ?? '—';
            const status  = t.status   as string ?? 'ACTIVE';
            const trialEnd = (t.trial_ends_at ?? (t as Record<string, unknown>).trial_end) as string | undefined;
            const id      = t.id as string;

            return (
              <motion.div
                key={id ?? i}
                initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                className="grid grid-cols-1 lg:grid-cols-[2.5fr_1fr_1fr_1fr_auto] gap-2 lg:gap-4 px-5 py-4 items-center hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center text-sm font-bold text-amber-600 shrink-0">
                    {name[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{name}</p>
                    <p className="text-xs text-muted-foreground">{city}</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{plan}</p>
                <p className="text-sm text-muted-foreground">{industry}</p>
                <div className="flex flex-col gap-1">
                  <span className={cn('inline-flex w-fit px-2 py-0.5 rounded-full text-[11px] font-medium', STATUS_COLOR[status] ?? STATUS_COLOR.ACTIVE)}>
                    {STATUS_LABEL[status] ?? status}
                  </span>
                  {trialEnd && (
                    <span className="text-[10px] text-muted-foreground">ينتهي {new Date(trialEnd).toLocaleDateString('ar-SA')}</span>
                  )}
                </div>
                <div className="relative">
                  <button
                    onClick={() => setOpenMenu(openMenu === id ? null : id)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  >
                    <MoreVertical size={15} />
                  </button>
                  {openMenu === id && (
                    <div className="absolute left-0 top-8 z-20 w-40 rounded-xl border border-border bg-card shadow-xl overflow-hidden">
                      <button onClick={() => { setOpenMenu(null); toast.info(`عرض النادي: ${name}`, { description: 'في وضع العرض التجريبي' }); }}
                        className="flex items-center gap-2 w-full px-3 py-2.5 text-sm text-foreground hover:bg-muted transition-colors">
                        <ExternalLink size={13} /> عرض النادي
                      </button>
                      <button
                        onClick={() => handleAction(status === 'SUSPENDED' ? 'تفعيل' : 'إيقاف', t)}
                        className="flex items-center gap-2 w-full px-3 py-2.5 text-sm text-foreground hover:bg-muted transition-colors"
                      >
                        {status === 'SUSPENDED' ? <RefreshCw size={13} /> : <Pause size={13} />}
                        {status === 'SUSPENDED' ? 'تفعيل' : 'إيقاف'}
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      <p className="text-xs text-muted-foreground">{tenants.length} نادي</p>
    </div>
  );
}
