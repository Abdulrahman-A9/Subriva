'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Tag, Plus, Search, Copy, Trash2, Edit3, CheckCircle2,
  Clock, AlertCircle, Percent, DollarSign, ToggleLeft, ToggleRight,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { Coupon } from '@atlascore/shared';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_COUPONS: Coupon[] = [
  {
    id: '1', code: 'WELCOME20', name: 'خصم الترحيب', description: 'خصم 20% للأعضاء الجدد',
    discount_type: 'PERCENTAGE', discount_value: 20, max_discount: 100,
    min_order_value: 0, usage_limit: 50, usage_count: 12, applies_to: 'ALL',
    is_active: true, valid_from: '2026-01-01T00:00:00Z', valid_until: '2026-12-31T23:59:00Z',
    status: 'ACTIVE', created_at: '2026-01-01T10:00:00Z',
  },
  {
    id: '2', code: 'SUMMER50', name: 'خصم الصيف', description: 'خصم 50 ريال على الاشتراكات',
    discount_type: 'FIXED', discount_value: 50, min_order_value: 200,
    usage_limit: 100, usage_count: 67, applies_to: 'MEMBERSHIP',
    is_active: true, valid_from: '2026-06-01T00:00:00Z', valid_until: '2026-08-31T23:59:00Z',
    status: 'ACTIVE', created_at: '2026-05-15T10:00:00Z',
  },
  {
    id: '3', code: 'RAMADAN30', name: 'عرض رمضان', description: 'خصم 30% خلال شهر رمضان',
    discount_type: 'PERCENTAGE', discount_value: 30, max_discount: 200,
    min_order_value: 150, usage_limit: 200, usage_count: 200, applies_to: 'ALL',
    is_active: false, valid_from: '2026-02-01T00:00:00Z', valid_until: '2026-03-01T23:59:00Z',
    status: 'EXPIRED', created_at: '2026-01-28T10:00:00Z',
  },
  {
    id: '4', code: 'VIPFREE', name: 'اشتراك VIP مجاني', description: 'اشتراك مجاني لأعضاء VIP',
    discount_type: 'PERCENTAGE', discount_value: 100,
    min_order_value: 0, usage_limit: null, usage_count: 3, applies_to: 'MEMBERSHIP',
    is_active: true, valid_from: '2026-01-01T00:00:00Z',
    status: 'ACTIVE', created_at: '2026-01-05T10:00:00Z',
  },
];

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const configs = {
    ACTIVE:   { icon: CheckCircle2, label: 'نشط',    className: 'text-emerald-600 bg-emerald-50  border-emerald-200' },
    INACTIVE: { icon: ToggleLeft,   label: 'معطّل',  className: 'text-slate-500   bg-slate-50   border-slate-200' },
    EXPIRED:  { icon: Clock,        label: 'منتهي',  className: 'text-amber-600   bg-amber-50   border-amber-200' },
  } as const;
  const cfg = configs[status as keyof typeof configs] ?? configs.INACTIVE;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${cfg.className}`}>
      <Icon size={11} />
      {cfg.label}
    </span>
  );
}

// ─── Coupon Card ──────────────────────────────────────────────────────────────

function CouponCard({
  coupon,
  onToggle,
  onDelete,
  onEdit,
}: {
  coupon: Coupon;
  onToggle: (id: string, active: boolean) => void;
  onDelete: (id: string) => void;
  onEdit: (coupon: Coupon) => void;
}) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(coupon.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const usagePct = coupon.usage_limit
    ? Math.round((coupon.usage_count / coupon.usage_limit) * 100)
    : null;

  return (
    <div className="relative rounded-xl border border-border bg-card p-4 space-y-3 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            {coupon.discount_type === 'PERCENTAGE'
              ? <Percent size={16} className="text-primary" />
              : <DollarSign size={16} className="text-primary" />
            }
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm text-foreground">{coupon.name}</p>
            <p className="text-xs text-muted-foreground truncate">{coupon.description}</p>
          </div>
        </div>
        <StatusBadge status={coupon.status} />
      </div>

      {/* Code */}
      <div className="flex items-center justify-between rounded-lg bg-muted/50 border border-dashed border-border px-3 py-2">
        <span className="font-mono font-bold text-sm tracking-wider text-foreground">{coupon.code}</span>
        <button
          onClick={copy}
          className="text-muted-foreground hover:text-foreground transition-colors"
          title="نسخ الكود"
        >
          {copied ? <CheckCircle2 size={14} className="text-emerald-500" /> : <Copy size={14} />}
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-muted/40 p-2">
          <p className="text-xs text-muted-foreground">الخصم</p>
          <p className="text-sm font-bold text-foreground">
            {coupon.discount_type === 'PERCENTAGE'
              ? `%${coupon.discount_value}`
              : `${coupon.discount_value} ر.س`}
          </p>
        </div>
        <div className="rounded-lg bg-muted/40 p-2">
          <p className="text-xs text-muted-foreground">الاستخدام</p>
          <p className="text-sm font-bold text-foreground">
            {coupon.usage_count}{coupon.usage_limit ? `/${coupon.usage_limit}` : '+'}
          </p>
        </div>
        <div className="rounded-lg bg-muted/40 p-2">
          <p className="text-xs text-muted-foreground">يُطبَّق على</p>
          <p className="text-sm font-bold text-foreground">
            {coupon.applies_to === 'ALL' ? 'الكل' : coupon.applies_to === 'POS' ? 'POS' : 'اشتراك'}
          </p>
        </div>
      </div>

      {/* Usage progress */}
      {usagePct !== null && (
        <div className="space-y-1">
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${usagePct >= 90 ? 'bg-destructive' : usagePct >= 70 ? 'bg-amber-500' : 'bg-primary'}`}
              style={{ width: `${Math.min(usagePct, 100)}%` }}
            />
          </div>
          <p className="text-[10px] text-muted-foreground text-left">{usagePct}% مستخدم</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between pt-1 border-t border-border">
        <div className="flex gap-1">
          <button
            onClick={() => onEdit(coupon)}
            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="تعديل"
          >
            <Edit3 size={14} />
          </button>
          <button
            onClick={() => onDelete(coupon.id)}
            className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
            title="حذف"
          >
            <Trash2 size={14} />
          </button>
        </div>
        <button
          onClick={() => onToggle(coupon.id, !coupon.is_active)}
          className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          {coupon.is_active
            ? <ToggleRight size={18} className="text-primary" />
            : <ToggleLeft size={18} />
          }
          {coupon.is_active ? 'إيقاف' : 'تفعيل'}
        </button>
      </div>
    </div>
  );
}

// ─── Create/Edit Modal ─────────────────────────────────────────────────────────

function CouponModal({
  coupon,
  onClose,
  onSave,
}: {
  coupon: Partial<Coupon> | null;
  onClose: () => void;
  onSave: (data: Partial<Coupon>) => void;
}) {
  const [form, setForm] = useState<Partial<Coupon>>(coupon ?? {
    code: '',
    name: '',
    description: '',
    discount_type: 'PERCENTAGE',
    discount_value: 10,
    min_order_value: 0,
    applies_to: 'ALL',
    is_active: true,
  });

  const set = (k: keyof Coupon, v: unknown) => setForm((prev: Partial<Coupon>) => ({ ...prev, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-card border border-border shadow-2xl overflow-y-auto max-h-[90vh]">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-lg font-bold text-foreground">
            {coupon?.id ? 'تعديل الكوبون' : 'إنشاء كوبون جديد'}
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1">✕</button>
        </div>

        <div className="p-6 space-y-4">
          {/* Code & Name */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">كود الخصم *</label>
              <input
                value={form.code ?? ''}
                onChange={e => set('code', e.target.value.toUpperCase())}
                placeholder="SAVE20"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-mono uppercase"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">اسم الكوبون *</label>
              <input
                value={form.name ?? ''}
                onChange={e => set('name', e.target.value)}
                placeholder="خصم الترحيب"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">الوصف</label>
            <input
              value={form.description ?? ''}
              onChange={e => set('description', e.target.value)}
              placeholder="وصف مختصر..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>

          {/* Discount type & value */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">نوع الخصم</label>
              <select
                value={form.discount_type}
                onChange={e => set('discount_type', e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              >
                <option value="PERCENTAGE">نسبة مئوية (%)</option>
                <option value="FIXED">مبلغ ثابت (ر.س)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                قيمة الخصم {form.discount_type === 'PERCENTAGE' ? '(%)' : '(ر.س)'}
              </label>
              <input
                type="number"
                value={form.discount_value ?? ''}
                onChange={e => set('discount_value', Number(e.target.value))}
                min={0}
                max={form.discount_type === 'PERCENTAGE' ? 100 : undefined}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Min order & max discount */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">حد أدنى للطلب (ر.س)</label>
              <input
                type="number"
                value={form.min_order_value ?? 0}
                onChange={e => set('min_order_value', Number(e.target.value))}
                min={0}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            {form.discount_type === 'PERCENTAGE' && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">حد أقصى للخصم (ر.س)</label>
                <input
                  type="number"
                  value={form.max_discount ?? ''}
                  onChange={e => set('max_discount', e.target.value ? Number(e.target.value) : null)}
                  min={0}
                  placeholder="غير محدود"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>

          {/* Usage limit & applies to */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">حد الاستخدام</label>
              <input
                type="number"
                value={form.usage_limit ?? ''}
                onChange={e => set('usage_limit', e.target.value ? Number(e.target.value) : null)}
                min={1}
                placeholder="غير محدود"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">يُطبَّق على</label>
              <select
                value={form.applies_to}
                onChange={e => set('applies_to', e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              >
                <option value="ALL">الكل</option>
                <option value="POS">نقطة البيع</option>
                <option value="MEMBERSHIP">الاشتراكات</option>
              </select>
            </div>
          </div>

          {/* Validity dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">صالح من</label>
              <input
                type="datetime-local"
                value={form.valid_from ? new Date(form.valid_from).toISOString().slice(0, 16) : ''}
                onChange={e => set('valid_from', new Date(e.target.value).toISOString())}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">صالح حتى</label>
              <input
                type="datetime-local"
                value={form.valid_until ? new Date(form.valid_until).toISOString().slice(0, 16) : ''}
                onChange={e => set('valid_until', e.target.value ? new Date(e.target.value).toISOString() : null)}
                placeholder="بدون تاريخ انتهاء"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Active toggle */}
          <label className="flex items-center gap-3 cursor-pointer">
            <div
              onClick={() => set('is_active', !form.is_active)}
              className={`relative w-10 h-6 rounded-full transition-colors ${form.is_active ? 'bg-primary' : 'bg-muted border border-border'}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${form.is_active ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-sm font-medium text-foreground">الكوبون نشط</span>
          </label>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 p-6 border-t border-border">
          <button
            onClick={onClose}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted transition-colors"
          >
            إلغاء
          </button>
          <button
            onClick={() => onSave(form)}
            disabled={!form.code || !form.name}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {coupon?.id ? 'حفظ التعديلات' : 'إنشاء الكوبون'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DiscountsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'EXPIRED'>('ALL');
  const [editingCoupon, setEditingCoupon] = useState<Partial<Coupon> | null | false>(false);

  const { data, isLoading } = useQuery({
    queryKey: ['coupons', search, filter],
    queryFn: async () => {
      try {
        const params: Record<string, string> = {};
        if (search) params.search = search;
        if (filter !== 'ALL') params.status = filter;
        return await apiClient.coupons.list(params);
      } catch {
        return { results: MOCK_COUPONS, pagination: { count: MOCK_COUPONS.length, total_pages: 1, current_page: 1, next: null, previous: null } };
      }
    },
    staleTime: 30_000,
  });

  const saveMutation = useMutation({
    mutationFn: (form: Partial<Coupon>) =>
      form.id ? apiClient.coupons.update(form.id, form) : apiClient.coupons.create(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
      setEditingCoupon(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.coupons.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['coupons'] }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      apiClient.coupons.update(id, { is_active: active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['coupons'] }),
  });

  const coupons = (data?.results ?? MOCK_COUPONS);
  const filtered = coupons.filter(c => {
    const matchSearch = !search || c.code.includes(search.toUpperCase()) || c.name.includes(search);
    const matchFilter = filter === 'ALL' || c.status === filter;
    return matchSearch && matchFilter;
  });

  const stats = {
    total:    coupons.length,
    active:   coupons.filter(c => c.status === 'ACTIVE').length,
    expired:  coupons.filter(c => c.status === 'EXPIRED').length,
    totalUses: coupons.reduce((s, c) => s + c.usage_count, 0),
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Tag size={24} className="text-primary" />
            الخصومات والكوبونات
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">إنشاء وإدارة كوبونات الخصم للاشتراكات ونقطة البيع</p>
        </div>
        <button
          onClick={() => setEditingCoupon({})}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus size={16} />
          كوبون جديد
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'إجمالي الكوبونات', value: stats.total,    icon: Tag,          color: 'text-primary' },
          { label: 'نشطة',             value: stats.active,   icon: CheckCircle2, color: 'text-emerald-500' },
          { label: 'منتهية',           value: stats.expired,  icon: Clock,        color: 'text-amber-500' },
          { label: 'مجموع الاستخدام',  value: stats.totalUses, icon: AlertCircle, color: 'text-blue-500' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
              <Icon size={18} className={color} />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="بحث بالكود أو الاسم..."
            className="w-full rounded-lg border border-border bg-background pr-9 pl-3 py-2 text-sm"
          />
        </div>
        <div className="flex gap-1.5">
          {(['ALL', 'ACTIVE', 'INACTIVE', 'EXPIRED'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                filter === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              {f === 'ALL' ? 'الكل' : f === 'ACTIVE' ? 'نشط' : f === 'INACTIVE' ? 'معطّل' : 'منتهي'}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-56 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
            <Tag size={28} className="text-muted-foreground" />
          </div>
          <div>
            <p className="font-semibold text-foreground">لا توجد كوبونات</p>
            <p className="text-sm text-muted-foreground mt-1">أنشئ كوبون جديد لتبدأ في تقديم الخصومات</p>
          </div>
          <button
            onClick={() => setEditingCoupon({})}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            <Plus size={16} />
            إنشاء كوبون
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(coupon => (
            <CouponCard
              key={coupon.id}
              coupon={coupon}
              onToggle={(id, active) => toggleMutation.mutate({ id, active })}
              onDelete={id => {
                if (confirm('هل أنت متأكد من حذف هذا الكوبون؟')) deleteMutation.mutate(id);
              }}
              onEdit={setEditingCoupon}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      {editingCoupon !== false && (
        <CouponModal
          coupon={editingCoupon}
          onClose={() => setEditingCoupon(false)}
          onSave={form => saveMutation.mutate(form)}
        />
      )}
    </div>
  );
}
