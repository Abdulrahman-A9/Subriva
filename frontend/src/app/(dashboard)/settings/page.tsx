'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect } from 'react';
import { Loader2, Palette, Globe, Building2, ShieldCheck, ExternalLink, Crown, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api';
import { useTenantStore } from '@/stores/tenant.store';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePlanStore } from '@/stores/plan.store';
import { SUBRIVE_PLANS } from '@/lib/plans';
import type { TenantSettings } from '@atlascore/shared';

const settingsSchema = z.object({
  color_primary:   z.string().regex(/^#[0-9a-fA-F]{6}$/, 'لون غير صالح').optional().or(z.literal('')),
  color_secondary: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'لون غير صالح').optional().or(z.literal('')),
  color_accent:    z.string().regex(/^#[0-9a-fA-F]{6}$/, 'لون غير صالح').optional().or(z.literal('')),
  language:        z.enum(['ar', 'en']),
  currency:        z.string().min(3).max(3),
  timezone:        z.string(),
  // Gym profile
  business_name:   z.string().max(120).optional().or(z.literal('')),
  vat_number:      z.string().max(20).optional().or(z.literal('')),
  phone:           z.string().max(20).optional().or(z.literal('')),
  address:         z.string().max(250).optional().or(z.literal('')),
});
type SettingsForm = z.infer<typeof settingsSchema>;

export default function SettingsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { tenant, applyTheme } = useTenantStore();
  const settings = tenant?.settings;
  const { contract } = usePlanStore();
  const plan = SUBRIVE_PLANS[contract.planId];

  const { data: gymProfile } = useQuery({
    queryKey: ['gym-profile'],
    queryFn: () => apiClient.gym.profile() as Promise<Record<string, string>>,
  });

  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<SettingsForm>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      color_primary:   settings?.color_primary   ?? '#6366f1',
      color_secondary: settings?.color_secondary ?? '#8b5cf6',
      color_accent:    settings?.color_accent    ?? '#06b6d4',
      language:        (settings?.language as 'ar' | 'en') ?? 'ar',
      currency:        settings?.currency        ?? 'SAR',
      timezone:        settings?.timezone        ?? 'Asia/Riyadh',
      business_name:   '',
      vat_number:      '',
      phone:           '',
      address:         '',
    },
  });

  // Pre-fill gym profile fields when data loads
  useEffect(() => {
    if (!gymProfile) return;
    reset((prev) => ({
      ...prev,
      business_name: gymProfile.business_name ?? prev.business_name ?? '',
      vat_number:    gymProfile.vat_number    ?? prev.vat_number    ?? '',
      phone:         gymProfile.phone         ?? prev.phone         ?? '',
      address:       gymProfile.address       ?? prev.address       ?? '',
    }));
  }, [gymProfile, reset]);

  const mutation = useMutation({
    mutationFn: async (data: SettingsForm) => {
      const { business_name, vat_number, phone: _phone, address: _addr, ...themeData } = data;
      // Save both in parallel
      const [updated] = await Promise.all([
        apiClient.tenants.updateSettings(themeData),
        apiClient.gym.updateProfile({ business_name, vat_number }),
      ]);
      return updated;
    },
    onSuccess: (updated) => {
      toast.success('تم حفظ الإعدادات');
      applyTheme(updated as TenantSettings);
      qc.invalidateQueries({ queryKey: ['tenant'] });
      qc.invalidateQueries({ queryKey: ['gym-profile'] });
    },
    onError: () => toast.error('فشل حفظ الإعدادات'),
  });

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">الإعدادات</h1>
        <p className="text-sm text-muted-foreground">تخصيص مظهر وإعدادات النادي</p>
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-6">
        {/* Brand colors */}
        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="font-semibold text-foreground flex items-center gap-2">
            <Palette size={16} className="text-primary" />
            ألوان العلامة التجارية
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {([
              { name: 'color_primary'   as const, label: 'اللون الأساسي' },
              { name: 'color_secondary' as const, label: 'اللون الثانوي' },
              { name: 'color_accent'    as const, label: 'لون التاكيد' },
            ]).map(({ name, label }) => (
              <div key={name} className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">{label}</label>
                <div className="flex items-center gap-2">
                  <input type="color" {...register(name)} className="h-10 w-12 rounded border border-border cursor-pointer" />
                  <input
                    {...register(name)}
                    placeholder="#6366f1"
                    className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-ring outline-none"
                    dir="ltr"
                  />
                </div>
                {errors[name] && <p className="text-xs text-destructive">{errors[name]?.message}</p>}
              </div>
            ))}
          </div>
        </section>

        {/* Regional */}
        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="font-semibold text-foreground flex items-center gap-2">
            <Globe size={16} className="text-primary" />
            الإعدادات الإقليمية
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">اللغة</label>
              <select {...register('language')} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-ring outline-none">
                <option value="ar">العربية</option>
                <option value="en">English</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">العملة</label>
              <select {...register('currency')} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-ring outline-none">
                <option value="SAR">ريال سعودي (SAR)</option>
                <option value="AED">درهم إماراتي (AED)</option>
                <option value="USD">دولار أمريكي (USD)</option>
                <option value="KWD">دينار كويتي (KWD)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">المنطقة الزمنية</label>
              <select {...register('timezone')} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-ring outline-none">
                <option value="Asia/Riyadh">توقيت الرياض (UTC+3)</option>
                <option value="Asia/Dubai">توقيت دبي (UTC+4)</option>
                <option value="Asia/Kuwait">توقيت الكويت (UTC+3)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={mutation.isPending || !isDirty}
            className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {mutation.isPending && <Loader2 size={14} className="animate-spin" />}
            حفظ الإعدادات
          </button>
        </div>
      </form>

      {/* ── Gym profile ──────────────────────────────────────────────────── */}
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h2 className="font-semibold text-foreground flex items-center gap-2">
          <Building2 size={16} className="text-primary" />
          معلومات النادي
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {([
            { name: 'business_name' as const, label: 'اسم النادي التجاري', placeholder: 'نادي الفجر الرياضي' },
            { name: 'vat_number'    as const, label: 'رقم ضريبة القيمة المضافة', placeholder: '300XXXXXXXXX' },
            { name: 'phone'         as const, label: 'رقم الهاتف', placeholder: '+966 5X XXX XXXX' },
            { name: 'address'       as const, label: 'العنوان', placeholder: 'المدينة، الحي، الشارع' },
          ]).map(({ name, label, placeholder }) => (
            <div key={name} className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">{label}</label>
              <input
                {...register(name)}
                placeholder={placeholder}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-ring outline-none"
              />
              {errors[name] && <p className="text-xs text-destructive">{errors[name]?.message}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* ── SubRive.gym Management ─────────────────────────────────────────── */}
      <Link
        href="/settings/subscription"
        className="block rounded-xl border border-border bg-card p-5 hover:bg-muted/30 transition-colors group"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
              <Crown size={18} className="text-amber-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">إدارة SubRive.gym</p>
              <p className="text-xs text-muted-foreground">العقد، الاشتراك، والباقة</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-left">
              <p className="text-sm font-bold text-foreground">{plan.name}</p>
              <p className={`text-xs font-medium ${
                contract.status === 'TRIALING'   ? 'text-amber-500' :
                contract.status === 'ACTIVE'     ? 'text-green-500' :
                contract.status === 'CANCELLED'  ? 'text-destructive' :
                'text-muted-foreground'
              }`}>
                {contract.status === 'TRIALING'  ? 'تجريبي' :
                 contract.status === 'ACTIVE'    ? 'نشط' :
                 contract.status === 'CANCELLED' ? 'ملغى' :
                 contract.status === 'PAST_DUE'  ? 'متأخر' : 'معلق'}
              </p>
            </div>
            <ChevronRight size={16} className="text-muted-foreground group-hover:text-foreground transition-colors" />
          </div>
        </div>
        {contract.status === 'TRIALING' && contract.trialEndDate && (
          <p className="mt-3 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-lg px-3 py-1.5">
            ⏳ التجربة تنتهي في {new Date(contract.trialEndDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
          </p>
        )}
      </Link>

      {/* ── Quick link to security ────────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => router.push('/settings/security')}
        className="w-full flex items-center justify-between rounded-xl border border-border bg-card p-5 hover:bg-muted/40 transition-colors group"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <ShieldCheck size={18} className="text-primary" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">الأمان والجلسات</p>
            <p className="text-xs text-muted-foreground">إدارة الأجهزة وإلغاء الجلسات</p>
          </div>
        </div>
        <ExternalLink size={16} className="text-muted-foreground group-hover:text-foreground transition-colors" />
      </button>
    </div>
  );
}
