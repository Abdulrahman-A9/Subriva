'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UserCog, UserPlus, Search, Mail, X, Loader2, Trash2, Copy, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { MOCK_STAFF } from '@/lib/mock-data';
import type { StaffUser } from '@atlascore/shared';
import FeatureGate from '@/components/ui/feature-gate';

const ROLE_LABELS: Record<string, string> = {
  TENANT_ADMIN: 'مدير النادي',
  TENANT_STAFF: 'موظف',
};

const ROLE_FILTERS = [
  { value: '', label: 'الكل' },
  { value: 'TENANT_ADMIN', label: 'المدراء' },
  { value: 'TENANT_STAFF', label: 'الموظفون' },
];

const inviteSchema = z.object({
  first_name: z.string().min(1, 'الاسم الأول مطلوب'),
  last_name:  z.string().min(1, 'اسم العائلة مطلوب'),
  email:      z.string().email('بريد إلكتروني غير صالح'),
});
type InviteForm = z.infer<typeof inviteSchema>;

export default function TeamPage() {
  const { isGuest } = useAuthStore();
  const qc = useQueryClient();
  const [role, setRole]         = useState('');
  const [search, setSearch]     = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [tempPw, setTempPw]     = useState<{ email: string; pw: string } | null>(null);
  const [copied, setCopied]     = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['staff-list'],
    queryFn: () =>
      isGuest
        ? Promise.resolve({ success: true, count: MOCK_STAFF.length, results: MOCK_STAFF as unknown as StaffUser[] })
        : apiClient.auth.staffList(),
  });

  const staff: StaffUser[] = data?.results ?? [];
  const filtered = staff.filter(s => {
    const matchRole   = !role   || s.role === role;
    const matchSearch = !search || s.full_name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase());
    return matchRole && matchSearch;
  });

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<InviteForm>({
    resolver: zodResolver(inviteSchema),
  });

  const inviteMutation = useMutation({
    mutationFn: (d: InviteForm) =>
      isGuest
        ? Promise.resolve({ success: true, data: { ...d, id: Date.now().toString(), role: 'TENANT_STAFF' as const, is_active: true, last_seen_at: null, created_at: new Date().toISOString(), full_name: `${d.first_name} ${d.last_name}`, temp_password: 'demo-pw-1234' } })
        : apiClient.auth.inviteStaff(d),
    onSuccess: (res) => {
      const pw = res.data?.temp_password;
      if (pw) setTempPw({ email: res.data.email, pw });
      setShowInvite(false);
      reset();
      qc.invalidateQueries({ queryKey: ['staff-list'] });
      toast.success('تمت إضافة الموظف بنجاح');
    },
    onError: (err: unknown) => toast.error((err as { message?: string })?.message ?? 'حدث خطأ'),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => isGuest ? Promise.resolve({ success: true, message: 'ok' }) : apiClient.auth.removeStaff(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['staff-list'] }); toast.success('تم حذف الموظف'); },
    onError: () => toast.error('فشل حذف الموظف'),
  });

  function copyPw(pw: string) {
    navigator.clipboard.writeText(pw).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }

  return (
    <FeatureGate feature="staff_portal">
    <div className="space-y-6 animate-fade-in">

      {/* Temp password notification */}
      {tempPw && (
        <div className="rounded-xl border border-success/40 bg-success/5 p-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-foreground mb-1">كلمة المرور المؤقتة</p>
            <p className="text-xs text-muted-foreground mb-2">أرسل هذه البيانات للموظف — لن تظهر مجدداً</p>
            <p className="text-xs text-muted-foreground">البريد: <span className="font-mono text-foreground">{tempPw.email}</span></p>
            <div className="flex items-center gap-2 mt-1">
              <span className="font-mono text-sm bg-muted rounded px-2 py-0.5 select-all">{tempPw.pw}</span>
              <button onClick={() => copyPw(tempPw.pw)} className="flex items-center gap-1 text-xs text-primary hover:underline">
                {copied ? <CheckCheck size={12} /> : <Copy size={12} />}
                {copied ? 'تم النسخ' : 'نسخ'}
              </button>
            </div>
          </div>
          <button onClick={() => setTempPw(null)} className="text-muted-foreground hover:text-foreground mt-0.5">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">الموظفون</h1>
          <p className="text-sm text-muted-foreground mt-1">{staff.length} موظف مسجّل</p>
        </div>
        <button
          onClick={() => setShowInvite(true)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <UserPlus size={15} />
          إضافة موظف
        </button>
      </div>

      {/* Filters + search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو البريد..."
            className="w-full rounded-lg border border-border bg-card pr-9 pl-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {ROLE_FILTERS.map(f => (
            <button key={f.value} onClick={() => setRole(f.value)}
              className={cn('rounded-full px-4 py-1.5 text-xs font-medium border transition-colors',
                role === f.value ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:bg-muted')}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center p-10">
            <div className="h-7 w-7 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">الاسم</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground hidden sm:table-cell">الدور</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">البريد الإلكتروني</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">الحالة</th>
                <th className="py-3 px-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(s => (
                <tr key={s.id} className="hover:bg-muted/20 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                        {s.first_name?.[0]}{s.last_name?.[0]}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{s.full_name}</p>
                        <p className="text-xs text-muted-foreground sm:hidden">{ROLE_LABELS[s.role] ?? s.role}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground hidden sm:table-cell">
                    <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium">
                      {ROLE_LABELS[s.role] ?? s.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 hidden md:table-cell">
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Mail size={10} />{s.email}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium',
                      s.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-muted text-muted-foreground')}>
                      {s.is_active ? 'نشط' : 'غير نشط'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-left">
                    {s.role !== 'TENANT_ADMIN' && (
                      <button
                        onClick={() => { if (!confirm(`حذف ${s.full_name}؟`)) return; removeMutation.mutate(s.id); }}
                        disabled={removeMutation.isPending}
                        className="text-xs text-destructive hover:underline flex items-center gap-1 disabled:opacity-40"
                      >
                        <Trash2 size={12} />حذف
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!isLoading && filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground text-sm">
            <UserCog size={32} className="mx-auto mb-2 opacity-30" />
            لا يوجد موظفون مطابقون
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {showInvite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h3 className="font-semibold text-foreground">إضافة موظف جديد</h3>
              <button onClick={() => { setShowInvite(false); reset(); }} className="text-muted-foreground hover:text-foreground"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit(d => inviteMutation.mutate(d))} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">الاسم الأول <span className="text-destructive">*</span></label>
                  <input {...register('first_name')} placeholder="محمد"
                    className={cn('w-full rounded-lg border bg-muted/30 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30', errors.first_name ? 'border-destructive' : 'border-border')} />
                  {errors.first_name && <p className="text-xs text-destructive">{errors.first_name.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">اسم العائلة <span className="text-destructive">*</span></label>
                  <input {...register('last_name')} placeholder="الزهراني"
                    className={cn('w-full rounded-lg border bg-muted/30 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30', errors.last_name ? 'border-destructive' : 'border-border')} />
                  {errors.last_name && <p className="text-xs text-destructive">{errors.last_name.message}</p>}
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">البريد الإلكتروني <span className="text-destructive">*</span></label>
                <input {...register('email')} type="email" placeholder="staff@example.com" dir="ltr"
                  className={cn('w-full rounded-lg border bg-muted/30 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30', errors.email ? 'border-destructive' : 'border-border')} />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>
              <p className="text-xs text-muted-foreground bg-muted/30 rounded-lg p-3">
                سيتم إنشاء كلمة مرور مؤقتة تظهر مرة واحدة فقط. شارك بيانات الدخول مع الموظف فور الإضافة.
              </p>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => { setShowInvite(false); reset(); }}
                  className="rounded-lg border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">إلغاء</button>
                <button type="submit" disabled={isSubmitting || inviteMutation.isPending}
                  className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors">
                  {inviteMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                  إضافة موظف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
    </FeatureGate>
  );
}
