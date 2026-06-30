'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Building2, Search, Filter, MoreHorizontal, CheckCircle2,
  AlertTriangle, Clock, XCircle, Eye, Ban, Zap, Download,
  Users, ArrowUpRight,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
// Tenant type defined locally as GymTenant

const MOCK_TENANTS = [
  { id: '1', name: 'نادي الفيصلية الرياضي', slug: 'alfaisaliah', owner_email: 'ahmed@faisaliah.com', owner_name: 'أحمد العتيبي', city: 'الرياض', country: 'SA', status: 'ACTIVE', plan_name: 'pro', members_count: 312, created_at: '2025-09-14T10:00:00Z', trial_ends_at: null },
  { id: '2', name: 'جيم الرياض العصري',     slug: 'riyadh-gym',  owner_email: 'moh@riyadhgym.com',  owner_name: 'محمد الزهراني', city: 'الرياض', country: 'SA', status: 'TRIAL', plan_name: 'elite', members_count: 48, created_at: '2026-03-01T14:00:00Z', trial_ends_at: '2026-03-15T00:00:00Z' },
  { id: '3', name: 'أكاديمي فيت',            slug: 'academi-fit', owner_email: 'sara@academifit.com', owner_name: 'سارة الحارثي', city: 'جدة', country: 'SA', status: 'ACTIVE', plan_name: 'basic', members_count: 87, created_at: '2026-02-28T09:00:00Z', trial_ends_at: null },
  { id: '4', name: 'برو فتنس سنتر',          slug: 'pro-fitness', owner_email: 'khalid@profitness.com', owner_name: 'خالد المالكي', city: 'الدمام', country: 'SA', status: 'ACTIVE', plan_name: 'pro', members_count: 198, created_at: '2026-01-10T11:00:00Z', trial_ends_at: null },
  { id: '5', name: 'ستارز جيم',              slug: 'stars-gym',   owner_email: 'fatima@starsgym.com', owner_name: 'فاطمة العمري', city: 'مكة', country: 'SA', status: 'TRIAL', plan_name: 'pro', members_count: 23, created_at: '2026-02-22T16:00:00Z', trial_ends_at: '2026-03-08T00:00:00Z' },
  { id: '6', name: 'ألفا فتنس',              slug: 'alpha-fit',   owner_email: 'ali@alphafit.com',   owner_name: 'علي القحطاني', city: 'الرياض', country: 'SA', status: 'SUSPENDED', plan_name: 'basic', members_count: 54, created_at: '2025-11-05T08:00:00Z', trial_ends_at: null },
  { id: '7', name: 'بوديفيت النخبة',         slug: 'bodyfit',     owner_email: 'naif@bodyfit.com',   owner_name: 'نايف الشهري', city: 'الطائف', country: 'SA', status: 'ACTIVE', plan_name: 'elite', members_count: 420, created_at: '2025-07-19T13:00:00Z', trial_ends_at: null },
  { id: '8', name: 'ماكس ويت جيم',           slug: 'maxweight',   owner_email: 'turki@maxweight.com', owner_name: 'تركي العسيري', city: 'أبها',  country: 'SA', status: 'ACTIVE', plan_name: 'pro', members_count: 143, created_at: '2025-12-08T15:00:00Z', trial_ends_at: null },
];

type GymTenant = typeof MOCK_TENANTS[0];

const STATUS_CONFIG = {
  ACTIVE:    { label: 'نشط',      icon: CheckCircle2, cls: 'text-emerald-600 bg-emerald-50  border-emerald-200' },
  TRIAL:     { label: 'تجريبي',   icon: Clock,        cls: 'text-blue-600   bg-blue-50   border-blue-200' },
  SUSPENDED: { label: 'موقوف',    icon: Ban,           cls: 'text-destructive bg-destructive/10 border-destructive/30' },
  CANCELLED: { label: 'ملغي',     icon: XCircle,      cls: 'text-slate-600  bg-slate-50  border-slate-200' },
  PENDING:   { label: 'معلّق',    icon: AlertTriangle, cls: 'text-amber-600  bg-amber-50  border-amber-200' },
} as const;

const PLAN_LABELS: Record<string, string> = {
  basic: '🌱 أساسي', pro: '⚡ احترافي', elite: '👑 النخبة', enterprise: '🏛️ مخصص',
};

export default function AdminGymsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch]     = useState('');
  const [statusFilter, setStatus] = useState('ALL');
  const [planFilter, setPlan]   = useState('ALL');
  const [selected, setSelected] = useState<GymTenant | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-tenants', search, statusFilter, planFilter],
    queryFn: async () => {
      try {
        const params: Record<string, string> = { search };
        if (statusFilter !== 'ALL') params.status = statusFilter;
        return await apiClient.tenants.list(params);
      } catch {
        return { results: MOCK_TENANTS as unknown as GymTenant[], pagination: { count: MOCK_TENANTS.length, total_pages: 1, current_page: 1, next: null, previous: null } };
      }
    },
  });

  const suspendMutation = useMutation({
    mutationFn: (id: string) => apiClient.tenants.suspend(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-tenants'] }),
  });

  const activateMutation = useMutation({
    mutationFn: (id: string) => apiClient.tenants.activate(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-tenants'] }),
  });

  const tenants = ((data?.results ?? MOCK_TENANTS) as unknown as GymTenant[]);

  const filtered = tenants.filter(t => {
    const matchSearch = !search || t.name.includes(search) || t.owner_name.includes(search) || t.owner_email.includes(search);
    const matchStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const matchPlan   = planFilter === 'ALL' || t.plan_name === planFilter;
    return matchSearch && matchStatus && matchPlan;
  });

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Building2 size={22} className="text-primary" />
            إدارة النوادي
          </h1>
          <p className="text-sm text-muted-foreground">{tenants.length} نادٍ مسجّل في المنصة</p>
        </div>
        <button className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">
          <Download size={14} />
          تصدير
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو البريد..."
            className="w-full rounded-lg border border-border bg-background pr-9 pl-3 py-2 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatus(e.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
        >
          <option value="ALL">كل الحالات</option>
          <option value="ACTIVE">نشط</option>
          <option value="TRIAL">تجريبي</option>
          <option value="SUSPENDED">موقوف</option>
        </select>
        <select
          value={planFilter}
          onChange={e => setPlan(e.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
        >
          <option value="ALL">كل الباقات</option>
          <option value="basic">أساسي</option>
          <option value="pro">احترافي</option>
          <option value="elite">النخبة</option>
          <option value="enterprise">مخصص</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full text-sm" dir="rtl">
          <thead className="border-b border-border bg-muted/30">
            <tr>
              {['النادي', 'المالك', 'المدينة', 'الباقة', 'الأعضاء', 'الحالة', 'تاريخ الانضمام', ''].map(h => (
                <th key={h} className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {[...Array(8)].map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-muted animate-pulse rounded" /></td>)}
                  </tr>
                ))
              : filtered.map(tenant => {
                  const status = STATUS_CONFIG[tenant.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.ACTIVE;
                  const StatusIcon = status.icon;
                  return (
                    <tr
                      key={tenant.id}
                      className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors cursor-pointer"
                      onClick={() => setSelected(tenant)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                            {tenant.name[0]}
                          </div>
                          <div>
                            <p className="font-medium text-foreground text-xs">{tenant.name}</p>
                            <p className="text-[10px] text-muted-foreground">{tenant.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs text-foreground">{tenant.owner_name}</p>
                        <p className="text-[10px] text-muted-foreground">{tenant.owner_email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{tenant.city ?? '—'}</td>
                      <td className="px-4 py-3 text-xs">{PLAN_LABELS[tenant.plan_name ?? 'basic']}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Users size={11} />
                          {(tenant as unknown as { members_count: number }).members_count?.toLocaleString('ar-SA') ?? '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${status.cls}`}>
                          <StatusIcon size={9} />
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[10px] text-muted-foreground">
                        {new Date(tenant.created_at).toLocaleDateString('ar-SA')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                          {tenant.status === 'SUSPENDED' ? (
                            <button
                              onClick={() => activateMutation.mutate(tenant.id)}
                              className="p-1.5 rounded-lg hover:bg-emerald-100 text-emerald-600 transition-colors"
                              title="تفعيل"
                            >
                              <Zap size={13} />
                            </button>
                          ) : (
                            <button
                              onClick={() => suspendMutation.mutate(tenant.id)}
                              className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
                              title="إيقاف"
                            >
                              <Ban size={13} />
                            </button>
                          )}
                          <button
                            onClick={() => setSelected(tenant)}
                            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                            title="عرض التفاصيل"
                          >
                            <Eye size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
            }
          </tbody>
        </table>
      </div>

      {/* Detail drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-end"
          onClick={() => setSelected(null)}
        >
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" />
          <div
            className="relative z-10 w-full max-w-sm h-screen bg-card border-r border-border shadow-2xl p-6 overflow-y-auto"
            dir="rtl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="font-bold text-foreground">{selected.name}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">{selected.slug}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>

            <div className="space-y-4">
              {[
                { label: 'المالك', value: selected.owner_name },
                { label: 'البريد', value: selected.owner_email },
                { label: 'المدينة', value: selected.city ?? '—' },
                { label: 'الباقة', value: PLAN_LABELS[selected.plan_name ?? 'basic'] },
                { label: 'الحالة', value: STATUS_CONFIG[selected.status as keyof typeof STATUS_CONFIG]?.label ?? selected.status },
                { label: 'الأعضاء', value: `${(selected as unknown as { members_count: number }).members_count?.toLocaleString('ar-SA') ?? '—'} عضو` },
                { label: 'تاريخ الانضمام', value: new Date(selected.created_at).toLocaleDateString('ar-SA', { dateStyle: 'long' }) },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between text-sm border-b border-border pb-2">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium text-foreground">{value}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex gap-2">
              {selected.status === 'SUSPENDED' ? (
                <button
                  onClick={() => { activateMutation.mutate(selected.id); setSelected(null); }}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-500 text-white py-2.5 text-sm font-semibold hover:bg-emerald-600 transition-colors"
                >
                  <Zap size={14} /> تفعيل النادي
                </button>
              ) : (
                <button
                  onClick={() => { if (confirm('هل تريد إيقاف هذا النادي؟')) { suspendMutation.mutate(selected.id); setSelected(null); } }}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-destructive text-destructive-foreground py-2.5 text-sm font-semibold hover:bg-destructive/90 transition-colors"
                >
                  <Ban size={14} /> إيقاف النادي
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
