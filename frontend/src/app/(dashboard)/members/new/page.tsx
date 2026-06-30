'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { useQuery, useMutation } from '@tanstack/react-query';
import { cn, formatCurrency } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { MOCK_GYM_PLANS } from '@/lib/mock-data';
import type { GymMembershipPlan } from '@atlascore/shared';

interface FormData {
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  gender: string;
  date_of_birth: string;
  plan_id: string;
  notes: string;
}

const EMPTY: FormData = {
  first_name: '', last_name: '', phone: '', email: '',
  gender: '', date_of_birth: '', plan_id: '', notes: '',
};

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">
        {label}{required && <span className="text-destructive mr-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

const INPUT = 'w-full rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors';

export default function NewMemberPage() {
  const router = useRouter();
  const { isGuest } = useAuthStore();
  const [form, setForm] = useState<FormData>(EMPTY);
  const [errors, setErrors] = useState<Partial<FormData>>({});

  const { data: plansRaw } = useQuery({
    queryKey: ['gym-plans'],
    queryFn: () =>
      isGuest
        ? Promise.resolve(MOCK_GYM_PLANS as GymMembershipPlan[])
        : apiClient.gym.membershipPlans(),
  });
  const plans: GymMembershipPlan[] = (plansRaw as GymMembershipPlan[] | undefined) ?? [];

  const selectedPlan = plans.find(p => String(p.id) === form.plan_id);

  const set = (k: keyof FormData, v: string) => {
    setForm(f => ({ ...f, [k]: v }));
    setErrors(e => ({ ...e, [k]: undefined }));
  };

  const validate = (): boolean => {
    const e: Partial<FormData> = {};
    if (!form.first_name.trim()) e.first_name = 'مطلوب';
    if (!form.last_name.trim())  e.last_name  = 'مطلوب';
    if (!form.phone.trim())      e.phone      = 'مطلوب';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const createMutation = useMutation({
    mutationFn: async (f: FormData) => {
      if (isGuest) {
        // Guest demo mode: just simulate success
        return { full_name: `${f.first_name} ${f.last_name}` };
      }
      const member = await apiClient.members.create({
        first_name: f.first_name,
        last_name:  f.last_name,
        phone:      f.phone,
        email:      f.email   || undefined,
        gender:     f.gender  || undefined,
        date_of_birth: f.date_of_birth || undefined,
        notes:      f.notes   || undefined,
      } as Parameters<typeof apiClient.members.create>[0]);
      if (f.plan_id && member.id) {
        await apiClient.members.createMembership({ member: member.id, plan: f.plan_id } as Parameters<typeof apiClient.members.createMembership>[0]);
      }
      return member;
    },
    onSuccess: (m) => {
      toast.success(`تم إضافة العضو ${(m as { full_name: string }).full_name} بنجاح`);
      router.push('/members');
    },
    onError: (err: unknown) => {
      const msg = (err as { message?: string })?.message ?? 'حدث خطأ أثناء إضافة العضو';
      toast.error(msg);
    },
  });

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    createMutation.mutate(form);
  };

  const loading = createMutation.isPending;

  return (
    <div className="max-w-2xl space-y-6 animate-fade-in">
      {/* Back */}
      <Link href="/members" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowRight size={14} />
        العودة إلى الأعضاء
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-foreground">إضافة عضو جديد</h1>
        <p className="text-sm text-muted-foreground mt-1">أدخل بيانات العضو الجديد لتسجيله في النادي</p>
      </div>

      <form onSubmit={submit} className="space-y-6">
        {/* Personal info */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-foreground border-b border-border pb-3">البيانات الشخصية</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="الاسم الأول" required>
              <input value={form.first_name} onChange={e => set('first_name', e.target.value)} placeholder="محمد" className={cn(INPUT, errors.first_name && 'border-destructive')} />
              {errors.first_name && <p className="text-xs text-destructive">{errors.first_name}</p>}
            </Field>
            <Field label="اسم العائلة" required>
              <input value={form.last_name} onChange={e => set('last_name', e.target.value)} placeholder="العتيبي" className={cn(INPUT, errors.last_name && 'border-destructive')} />
              {errors.last_name && <p className="text-xs text-destructive">{errors.last_name}</p>}
            </Field>
            <Field label="رقم الجوال" required>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="05xxxxxxxx" dir="ltr" className={cn(INPUT, errors.phone && 'border-destructive')} />
              {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
            </Field>
            <Field label="البريد الإلكتروني">
              <input value={form.email} onChange={e => set('email', e.target.value)} type="email" placeholder="example@email.com" dir="ltr" className={INPUT} />
            </Field>
            <Field label="الجنس">
              <select value={form.gender} onChange={e => set('gender', e.target.value)} className={INPUT}>
                <option value="">-- اختر --</option>
                <option value="M">ذكر</option>
                <option value="F">أنثى</option>
              </select>
            </Field>
            <Field label="تاريخ الميلاد">
              <input value={form.date_of_birth} onChange={e => set('date_of_birth', e.target.value)} type="date" className={INPUT} />
            </Field>
          </div>
        </div>

        {/* Plan selection */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-foreground border-b border-border pb-3">الخطة والاشتراك</h2>
          <Field label="اختر الخطة">
            <select value={form.plan_id} onChange={e => set('plan_id', e.target.value)} className={INPUT}>
              <option value="">-- بدون خطة الآن --</option>
              {plans.map(p => (
                <option key={p.id} value={String(p.id)}>{p.name} — {formatCurrency(p.price)} / {p.duration_display}</option>
              ))}
            </select>
          </Field>
          {selectedPlan && (
            <div className="rounded-lg border border-border bg-muted/30 p-4 grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">السعر</p>
                <p className="font-semibold text-foreground mt-0.5">{formatCurrency(selectedPlan.price)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">المدة</p>
                <p className="font-semibold text-foreground mt-0.5">{selectedPlan.duration_display}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">الوصف</p>
                <p className="font-semibold text-foreground mt-0.5 truncate">{selectedPlan.description}</p>
              </div>
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-foreground border-b border-border pb-3">ملاحظات</h2>
          <Field label="ملاحظات إضافية">
            <textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={3} placeholder="أي ملاحظات خاصة بالعضو..." className={cn(INPUT, 'resize-none')} />
          </Field>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 justify-end">
          <Link href="/members" className="rounded-lg border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">
            إلغاء
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
          >
            {loading ? (
              <span className="h-4 w-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />
            ) : (
              <UserPlus size={15} />
            )}
            حفظ العضو
          </button>
        </div>
      </form>
    </div>
  );
}
