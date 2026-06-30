'use client';

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScanLine, LogIn, LogOut, Loader2, QrCode, KeyboardIcon } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { MOCK_ATTENDANCE } from '@/lib/mock-data';
import type { AttendanceRecord } from '@atlascore/shared';
import FeatureGate from '@/components/ui/feature-gate';

// Dynamically import QR scanner (browser-only, no SSR)
const QrScanner = dynamic(() => import('@/components/ui/qr-scanner'), {
  ssr: false,
  loading: () => (
    <div className="flex justify-center py-10">
      <div className="h-7 w-7 rounded-full border-4 border-primary border-t-transparent animate-spin" />
    </div>
  ),
});

const checkInSchema = z.object({
  member_id: z.string().min(1, 'مطلوب'),
});
type CheckInForm = z.infer<typeof checkInSchema>;

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
}

type CheckInMode = 'manual' | 'qr';

export default function AttendancePage() {
  const qc = useQueryClient();
  const { isGuest } = useAuthStore();
  const today = new Date().toISOString().slice(0, 10);
  const [mode, setMode] = useState<CheckInMode>('manual');
  const [lastQrMemberId, setLastQrMemberId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['attendance', today],
    queryFn: () =>
      isGuest
        ? Promise.resolve({ results: MOCK_ATTENDANCE, pagination: { count: MOCK_ATTENDANCE.length, total_pages: 1, current_page: 1, next: null, previous: null } })
        : apiClient.members.attendanceList({ date: today }),
    refetchInterval: isGuest ? false : 15_000,
  });

  const records: AttendanceRecord[] = data?.results ?? [];

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CheckInForm>({
    resolver: zodResolver(checkInSchema),
  });

  const checkIn = useMutation({
    mutationFn: ({ member_id }: CheckInForm) =>
      isGuest
        ? Promise.resolve({ id: 'mock-' + Date.now(), member: member_id, member_name: member_id, check_in_at: new Date().toISOString(), check_out_at: null, method: 'MANUAL', duration_minutes: null } as AttendanceRecord)
        : apiClient.members.checkIn(member_id),
    onSuccess: () => {
      toast.success('تم تسجيل الدخول بنجاح');
      reset();
      if (!isGuest) qc.invalidateQueries({ queryKey: ['attendance'] });
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? 'حدث خطأ');
    },
  });

  const checkOut = useMutation({
    mutationFn: (memberId: string) =>
      isGuest
        ? Promise.resolve({ id: memberId } as AttendanceRecord)
        : apiClient.members.checkOut(memberId),
    onSuccess: () => {
      toast.success('تم تسجيل الخروج');
      if (!isGuest) qc.invalidateQueries({ queryKey: ['attendance'] });
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? 'حدث خطأ');
    },
  });

  // Handle QR scan result — extract member_id from QR data
  const handleQrScan = useCallback((raw: string) => {
    // QR codes might contain just an ID, or a URL like /members/m1
    const memberId = raw.split('/').pop()?.trim() ?? raw.trim();
    if (!memberId || memberId === lastQrMemberId) return;
    setLastQrMemberId(memberId);
    checkIn.mutate({ member_id: memberId });
    // Reset cooldown after 3 seconds to allow next scan
    setTimeout(() => setLastQrMemberId(null), 3000);
  }, [checkIn, lastQrMemberId]);

  return (
    <FeatureGate feature="attendance">
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">الحضور</h1>
        <p className="text-sm text-muted-foreground">
          {records.length} سجل اليوم — {new Date().toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Check‑in form */}
      <div className="rounded-xl border border-border bg-card p-5 max-w-md">
        {/* Mode tabs */}
        <div className="flex gap-1 rounded-xl border border-border bg-muted/40 p-1 mb-4">
          <button
            onClick={() => setMode('manual')}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm font-medium transition-colors',
              mode === 'manual' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <KeyboardIcon size={14} />
            يدوي
          </button>
          <button
            onClick={() => setMode('qr')}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm font-medium transition-colors',
              mode === 'qr' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <QrCode size={14} />
            QR كود
          </button>
        </div>

        {mode === 'manual' ? (
          <>
            <h2 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <ScanLine size={16} className="text-primary" />
              تسجيل دخول يدوي
            </h2>
            <form
              onSubmit={handleSubmit((d) => checkIn.mutate(d))}
              className="flex gap-2"
            >
              <input
                {...register('member_id')}
                placeholder="معرّف العضو أو رقمه"
                className={cn(
                  'flex-1 rounded-lg border bg-background px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:border-transparent outline-none',
                  errors.member_id ? 'border-destructive' : 'border-border'
                )}
              />
              <button
                type="submit"
                disabled={checkIn.isPending}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 transition-all"
              >
                {checkIn.isPending ? <Loader2 size={14} className="animate-spin" /> : <LogIn size={14} />}
                دخول
              </button>
            </form>
          </>
        ) : (
          <>
            <h2 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <QrCode size={16} className="text-primary" />
              مسح QR كود
            </h2>
            <QrScanner
              onScan={handleQrScan}
              onError={(e) => toast.error(e)}
            />
            {checkIn.isPending && (
              <div className="flex items-center gap-2 justify-center text-sm text-muted-foreground mt-2">
                <Loader2 size={14} className="animate-spin" />
                جاري تسجيل الدخول...
              </div>
            )}
          </>
        )}
      </div>

      {/* Today's attendance list */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center p-10">
            <div className="h-7 w-7 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          </div>
        ) : records.length === 0 ? (
          <p className="text-center text-muted-foreground text-sm p-10">لا يوجد سجلات اليوم</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">العضو</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">وقت الدخول</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">وقت الخروج</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">الطريقة</th>
                <th className="py-3 px-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-muted/20 transition-colors">
                  <td className="py-3 px-4 font-medium text-foreground">{r.member_name}</td>
                  <td className="py-3 px-4 text-muted-foreground">{formatTime(r.check_in_at)}</td>
                  <td className="py-3 px-4 text-muted-foreground">
                    {r.check_out_at ? formatTime(r.check_out_at) : (
                      <span className="text-success text-xs font-medium">داخل الآن</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground text-xs">{r.method}</td>
                  <td className="py-3 px-4 text-left">
                    {!r.check_out_at && (
                      <button
                        onClick={() => checkOut.mutate(r.member)}
                        disabled={checkOut.isPending}
                        className="flex items-center gap-1 text-xs text-destructive hover:underline disabled:opacity-50"
                      >
                        <LogOut size={12} />
                        خروج
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
    </FeatureGate>
  );
}
