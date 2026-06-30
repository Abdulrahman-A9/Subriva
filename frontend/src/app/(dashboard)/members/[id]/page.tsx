'use client';

import { use, useState, useRef } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { ArrowRight, Calendar, Phone, Mail, Snowflake, RefreshCw, X, ScanLine, QrCode, Trash2, Camera } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { MOCK_MEMBERS, MOCK_MEMBERSHIPS, MOCK_ATTENDANCE, MOCK_GYM_PLANS } from '@/lib/mock-data';
import type { GymMembershipPlan, AttendanceRecord, Membership } from '@atlascore/shared';

const STATUS_BADGE: Record<string, string> = {
  ACTIVE:    'bg-success/10 text-success',
  INACTIVE:  'bg-muted text-muted-foreground',
  FROZEN:    'bg-warning/10 text-warning',
  SUSPENDED: 'bg-destructive/10 text-destructive',
};

const MS_STATUS_BADGE: Record<string, string> = {
  ACTIVE:   'bg-success/10 text-success',
  EXPIRED:  'bg-muted text-muted-foreground',
  FROZEN:   'bg-warning/10 text-warning',
  CANCELLED:'bg-destructive/10 text-destructive',
};

const METHOD_LABEL: Record<string, string> = {
  MANUAL: 'يدوي', BARCODE: 'باركود', FINGERPRINT: 'بصمة', QR: 'QR', QR_CODE: 'QR Code',
};

const TABS = [
  { id: 'subs',       label: 'الاشتراكات' },
  { id: 'attendance', label: 'الحضور' },
];

export default function MemberDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const qc = useQueryClient();
  const { isGuest } = useAuthStore();
  const [tab, setTab] = useState('subs');
  const [showRenew, setShowRenew] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);

  const { data: member, isLoading } = useQuery({
    queryKey: ['member', id],
    queryFn: () =>
      isGuest
        ? Promise.resolve(MOCK_MEMBERS.find((m) => m.id === id) ?? MOCK_MEMBERS[0])
        : apiClient.members.get(id),
  });

  const { data: memberships } = useQuery({
    queryKey: ['member-memberships', id],
    queryFn: () =>
      isGuest
        ? Promise.resolve({ results: MOCK_MEMBERSHIPS.filter((ms) => ms.member === id).length
            ? MOCK_MEMBERSHIPS.filter((ms) => ms.member === id)
            : MOCK_MEMBERSHIPS.slice(0, 3) })
        : apiClient.members.memberships(id),
    enabled: !!member,
  });

  // Attendance — real API
  const { data: attendanceData } = useQuery({
    queryKey: ['member-attendance', id],
    queryFn: () =>
      isGuest
        ? Promise.resolve({ results: MOCK_ATTENDANCE.filter(a => a.member === id).length
            ? MOCK_ATTENDANCE.filter(a => a.member === id)
            : MOCK_ATTENDANCE.slice(0, 4) })
        : apiClient.members.attendanceList({ member: id, page_size: 50 }),
    enabled: tab === 'attendance',
  });
  const attendanceLogs: AttendanceRecord[] = (attendanceData as { results: AttendanceRecord[] } | undefined)?.results ?? [];

  // Plans for renew modal — real API
  const { data: plansRaw } = useQuery({
    queryKey: ['gym-plans'],
    queryFn: () =>
      isGuest
        ? Promise.resolve(MOCK_GYM_PLANS as GymMembershipPlan[])
        : apiClient.gym.membershipPlans(),
    enabled: showRenew,
  });
  const plans: GymMembershipPlan[] = (plansRaw as GymMembershipPlan[] | undefined) ?? [];
  const selectedPlan = plans.find(p => String(p.id) === selectedPlanId);

  // Renew mutation
  const renewMutation = useMutation({
    mutationFn: (planId: string) =>
      isGuest
        ? Promise.resolve({})
        : apiClient.members.createMembership({ member: id, plan: planId } as Parameters<typeof apiClient.members.createMembership>[0]),
    onSuccess: () => {
      toast.success(`تم تجديد اشتراك ${member?.full_name ?? ''} بنجاح`);
      setShowRenew(false);
      setSelectedPlanId('');
      qc.invalidateQueries({ queryKey: ['member-memberships', id] });
      qc.invalidateQueries({ queryKey: ['member', id] });
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? 'فشل تجديد الاشتراك');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: () =>
      isGuest
        ? Promise.resolve()
        : apiClient.members.delete(id),
    onSuccess: () => {
      toast.success('تم حذف العضو بنجاح');
      router.push('/members');
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? 'فشل حذف العضو');
    },
  });

  // Photo upload mutation
  const uploadPhotoMutation = useMutation({
    mutationFn: (file: File) =>
      isGuest
        ? Promise.resolve({ photo_url: URL.createObjectURL(file) })
        : apiClient.members.uploadPhoto(id, file),
    onSuccess: () => {
      toast.success('تم تحديث صورة العضو');
      qc.invalidateQueries({ queryKey: ['member', id] });
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? 'فشل رفع الصورة');
    },
  });

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadPhotoMutation.mutate(file);
    // Reset input so same file can be selected again
    e.target.value = '';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!member) return <p className="text-center text-muted-foreground">العضو غير موجود</p>;

  const activeMembership = memberships?.results?.find((m: Membership) => m.status === 'ACTIVE');

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      {/* Back */}
      <Link href="/members" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowRight size={14} />
        العودة إلى الأعضاء
      </Link>

      {/* Profile card */}
      <div className="rounded-xl border border-border bg-card p-6 flex gap-5 items-start flex-wrap">
        {/* Avatar with photo upload */}
        <div className="relative group shrink-0">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary overflow-hidden">
            {member.photo_url ? (
              <img src={member.photo_url} alt={member.full_name} className="h-full w-full object-cover" />
            ) : (
              member.full_name.charAt(0)
            )}
          </div>
          {/* Upload overlay */}
          <button
            onClick={() => photoInputRef.current?.click()}
            disabled={uploadPhotoMutation.isPending}
            className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer disabled:cursor-wait"
            title="تغيير الصورة"
          >
            <Camera size={16} className="text-white" />
          </button>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handlePhotoChange}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-foreground">{member.full_name}</h1>              <button
                onClick={() => setShowQR(true)}
                className="flex items-center gap-1.5 rounded-lg bg-muted/60 border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <QrCode size={12}/>
                QR الدخول
              </button>            <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium', STATUS_BADGE[member.status] ?? '')}>
              {member.status}
            </span>
          </div>
          <p className="text-sm text-muted-foreground font-mono mt-1">{member.member_number}</p>
          <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
            {member.phone && <span className="flex items-center gap-1.5" dir="ltr"><Phone size={13}/>{member.phone}</span>}
            {member.email && <span className="flex items-center gap-1.5"><Mail size={13}/>{member.email}</span>}
            {member.date_of_birth && <span className="flex items-center gap-1.5"><Calendar size={13}/>{formatDate(member.date_of_birth)}</span>}
          </div>
        </div>
        {/* Delete button */}
        <button
          onClick={() => setShowDelete(true)}
          className="self-start p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
          title="حذف العضو"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Active membership quick view */}
      {activeMembership && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <Snowflake size={16} className="text-primary" />
              الاشتراك الحالي
            </h2>
            <button
              onClick={() => setShowRenew(true)}
              className="flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
            >
              <RefreshCw size={13} />
              تجديد الاشتراك
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div><p className="text-muted-foreground text-xs mb-0.5">الخطة</p><p className="font-medium text-foreground">{activeMembership.plan_name}</p></div>
            <div><p className="text-muted-foreground text-xs mb-0.5">تاريخ البدء</p><p className="font-medium text-foreground">{formatDate(activeMembership.start_date)}</p></div>
            <div><p className="text-muted-foreground text-xs mb-0.5">تاريخ الانتهاء</p><p className="font-medium text-foreground">{formatDate(activeMembership.end_date)}</p></div>
            <div><p className="text-muted-foreground text-xs mb-0.5">الحالة</p>
              <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium', MS_STATUS_BADGE[activeMembership.status] ?? '')}>
                {activeMembership.status}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-border flex gap-0">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'px-5 py-2.5 text-sm font-medium border-b-2 transition-colors',
              tab === t.id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: Subscriptions */}
      {tab === 'subs' && memberships?.results && memberships.results.length > 0 && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="text-right py-2.5 px-4 font-medium text-muted-foreground">الخطة</th>
                <th className="text-right py-2.5 px-4 font-medium text-muted-foreground hidden sm:table-cell">البدء</th>
                <th className="text-right py-2.5 px-4 font-medium text-muted-foreground hidden sm:table-cell">الانتهاء</th>
                <th className="text-right py-2.5 px-4 font-medium text-muted-foreground">السعر</th>
                <th className="text-right py-2.5 px-4 font-medium text-muted-foreground">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {memberships.results.map((ms: Membership) => (
                <tr key={ms.id} className="hover:bg-muted/20">
                  <td className="py-2.5 px-4 text-foreground">{ms.plan_name}</td>
                  <td className="py-2.5 px-4 text-muted-foreground hidden sm:table-cell">{formatDate(ms.start_date)}</td>
                  <td className="py-2.5 px-4 text-muted-foreground hidden sm:table-cell">{formatDate(ms.end_date)}</td>
                  <td className="py-2.5 px-4 text-foreground">{formatCurrency(ms.price_paid)}</td>
                  <td className="py-2.5 px-4">
                    <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium', MS_STATUS_BADGE[ms.status] ?? '')}>
                      {ms.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab: Attendance */}
      {tab === 'attendance' && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {attendanceLogs.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-sm">
              <ScanLine size={28} className="mx-auto mb-2 opacity-30" />
              لا يوجد سجل حضور
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="text-right py-2.5 px-4 font-medium text-muted-foreground">وقت الدخول</th>
                  <th className="text-right py-2.5 px-4 font-medium text-muted-foreground hidden sm:table-cell">وقت الخروج</th>
                  <th className="text-right py-2.5 px-4 font-medium text-muted-foreground">طريقة التسجيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {attendanceLogs.map((a: AttendanceRecord) => (
                  <tr key={a.id} className="hover:bg-muted/20">
                    <td className="py-2.5 px-4 text-foreground font-mono text-xs">{a.check_in_at}</td>
                    <td className="py-2.5 px-4 text-muted-foreground font-mono text-xs hidden sm:table-cell">{a.check_out_at ?? '—'}</td>
                    <td className="py-2.5 px-4">
                      <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs">
                        {METHOD_LABEL[a.method] ?? a.method}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* QR Code modal */}
      {showQR && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4" onClick={() => setShowQR(false)}>
          <div
            className="w-full max-w-xs rounded-2xl border border-border bg-card shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <QrCode size={15} className="text-primary"/>
                رمز QR للدخول
              </h3>
              <button onClick={() => setShowQR(false)} className="text-muted-foreground hover:text-foreground">
                <X size={16}/>
              </button>
            </div>
            <div className="p-6 flex flex-col items-center gap-5">
              <div className="rounded-xl border-2 border-primary/20 bg-white p-4 shadow-inner">
                <QRCodeSVG
                  value={`MEMBER:${member.member_number}:${member.id}`}
                  size={180}
                  level="H"
                  includeMargin={false}
                  fgColor="#111827"
                />
              </div>
              <div className="text-center space-y-1">
                <p className="font-bold text-foreground text-base">{member.full_name}</p>
                <p className="font-mono text-sm text-muted-foreground">{member.member_number}</p>
                <p className="text-xs text-muted-foreground">امسح الرمز عند بوابة الدخول</p>
              </div>
            </div>
            <div className="px-5 pb-5">
              <button
                onClick={() => { setShowQR(false); toast.success(`تم طباعة رمز QR لـ ${member.full_name}`); }}
                className="w-full rounded-xl bg-primary py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                طباعة الرمز
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Renew modal */}
      {showRenew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h3 className="font-semibold text-foreground">تجديد الاشتراك</h3>
              <button onClick={() => setShowRenew(false)} className="text-muted-foreground hover:text-foreground"><X size={16}/></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">اختر الخطة <span className="text-destructive">*</span></label>
                <select value={selectedPlanId} onChange={e => setSelectedPlanId(e.target.value)}
                  className="w-full rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30">
                  <option value="">— اختر خطة —</option>
                  {plans.map(p => (
                    <option key={p.id} value={String(p.id)}>{p.name} — {formatCurrency(p.price)}</option>
                  ))}
                </select>
              </div>
              {selectedPlan && (
                <div className="rounded-lg border border-border bg-muted/30 p-3 grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-xs text-muted-foreground">السعر</p><p className="font-semibold text-foreground">{formatCurrency(selectedPlan.price)}</p></div>
                  <div><p className="text-xs text-muted-foreground">المدة</p><p className="font-semibold text-foreground">{selectedPlan.duration_display}</p></div>
                </div>
              )}
            </div>
            <div className="flex gap-3 justify-end px-6 pb-5">
              <button onClick={() => setShowRenew(false)} className="rounded-lg border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">إلغاء</button>
              <button
                disabled={renewMutation.isPending}
                onClick={() => {
                  if (!selectedPlanId) { toast.error('اختر خطة أولاً'); return; }
                  renewMutation.mutate(selectedPlanId);
                }}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
              >
                {renewMutation.isPending ? (
                  <span className="h-3.5 w-3.5 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />
                ) : (
                  <RefreshCw size={13} />
                )}
                تأكيد التجديد
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Delete confirm modal */}
      {showDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h3 className="font-semibold text-foreground text-destructive">حذف العضو</h3>
              <button onClick={() => setShowDelete(false)} className="text-muted-foreground hover:text-foreground"><X size={16}/></button>
            </div>
            <div className="px-6 py-5 text-sm text-muted-foreground">
              هل أنت متأكد من حذف العضو <span className="font-semibold text-foreground">{member.full_name}</span>؟
              <br />
              <span className="text-destructive text-xs mt-1 block">لا يمكن التراجع عن هذه العملية.</span>
            </div>
            <div className="flex gap-3 justify-end px-6 pb-5">
              <button onClick={() => setShowDelete(false)} className="rounded-lg border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">إلغاء</button>
              <button
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
                className="flex items-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-white hover:bg-destructive/90 disabled:opacity-60 transition-colors"
              >
                {deleteMutation.isPending ? (
                  <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                ) : (
                  <Trash2 size={13} />
                )}
                تأكيد الحذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
