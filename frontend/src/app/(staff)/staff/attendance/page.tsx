'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ScanLine, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { MOCK_ATTENDANCE, MOCK_MEMBERS } from '@/lib/mock-data';
import type { AttendanceRecord } from '@atlascore/shared';

export default function StaffAttendance() {
  const { isGuest } = useAuthStore();
  const [memberId, setMemberId] = useState('');
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);

  // Real today's attendance split into active + completed
  const { data: todayAttData, refetch } = useQuery({
    queryKey: ['staff-attendance', today],
    queryFn:  () => apiClient.members.attendanceList({ date: today, page_size: 200 }),
    staleTime: 15_000,
    refetchInterval: 30_000,
    enabled: !isGuest,
  });

  const allToday: AttendanceRecord[] = isGuest
    ? (MOCK_ATTENDANCE as unknown as AttendanceRecord[])
    : (todayAttData?.results ?? []);

  const activeVisits    = allToday.filter(a => !a.check_out_at);
  const completedVisits = allToday.filter(a =>  a.check_out_at);

  // Check-in mutation
  const checkInMutation = useMutation({
    mutationFn: (id: string) => apiClient.members.checkIn(id, 'MANUAL'),
    onSuccess: (record) => {
      toast.success(`تم تسجيل دخول العضو`, {
        description: new Date(record.check_in_at).toLocaleTimeString('ar-SA'),
      });
      qc.invalidateQueries({ queryKey: ['staff-attendance'] });
      qc.invalidateQueries({ queryKey: ['today-checkins'] });
      qc.invalidateQueries({ queryKey: ['today-attendance'] });
      setMemberId('');
    },
    onError: (err: Error) => toast.error(err.message || 'تعذر تسجيل الدخول'),
  });

  // Check-out mutation
  const checkOutMutation = useMutation({
    mutationFn: (membId: string) => apiClient.members.checkOut(membId),
    onSuccess: () => {
      toast.success('تم تسجيل الخروج بنجاح');
      qc.invalidateQueries({ queryKey: ['staff-attendance'] });
      qc.invalidateQueries({ queryKey: ['today-checkins'] });
      qc.invalidateQueries({ queryKey: ['today-attendance'] });
    },
    onError: (err: Error) => toast.error(err.message || 'تعذر تسجيل الخروج'),
  });

  const handleCheckin = () => {
    if (!memberId.trim()) { toast.error('أدخل رقم العضو أو رقم الهاتف'); return; }
    if (isGuest) {
      toast.success(`تم تسجيل دخول العضو رقم ${memberId}`, { description: new Date().toLocaleTimeString('ar-SA') });
      setMemberId('');
      return;
    }
    checkInMutation.mutate(memberId.trim());
  };

  const handleCheckout = (record: AttendanceRecord, idx: number) => {
    if (isGuest) { toast.success('تم تسجيل الخروج بنجاح'); return; }
    const membId = record.member;
    if (!membId) { toast.error('لم يتم التعرف على العضو'); return; }
    checkOutMutation.mutate(membId);
  };

  const checkingOut = checkOutMutation.isPending || checkInMutation.isPending;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
          <ScanLine size={20} className="text-blue-500" />
          تسجيل الحضور
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">تسجيل دخول وخروج الأعضاء</p>
      </div>

      {/* Check-in terminal */}
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border-2 border-dashed border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20 p-8 text-center"
      >
        <div className="h-16 w-16 rounded-2xl bg-blue-600 flex items-center justify-center mx-auto mb-4">
          <ScanLine size={30} className="text-white" />
        </div>
        <h2 className="font-semibold text-foreground mb-1">محطة تسجيل الحضور</h2>
        <p className="text-sm text-muted-foreground mb-5">أدخل رقم العضو أو رقم الهاتف</p>
        <div className="flex gap-3 max-w-sm mx-auto">
          <input
            type="text"
            dir="rtl"
            value={memberId}
            onChange={e => setMemberId(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCheckin()}
            placeholder="مثال: 05xxxxxxxx"
            className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleCheckin}
            disabled={checkInMutation.isPending}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-md"
          >
            {checkInMutation.isPending
              ? <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              : <ScanLine size={16} />
            }
            دخول
          </button>
        </div>
      </motion.div>

      {/* Active inside */}
      {activeVisits.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-card overflow-hidden"
        >
          <div className="px-5 py-3 border-b border-border bg-emerald-50/50 dark:bg-emerald-950/20">
            <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              داخل النادي الآن ({activeVisits.length})
            </h3>
          </div>
          <div className="divide-y divide-border">
            {activeVisits.map((a, i) => (
              <div key={a.id ?? i} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center text-xs font-bold text-emerald-600 shrink-0">
                    {a.member_name?.[0] ?? '؟'}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{a.member_name ?? String(a.member ?? 'عضو')}</p>
                    <p className="text-xs text-muted-foreground">دخل {new Date(a.check_in_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleCheckout(a, i)}
                  disabled={checkingOut}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                    checkingOut
                      ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 cursor-not-allowed'
                      : 'bg-red-100 dark:bg-red-900/30 text-red-600 hover:bg-red-200',
                  )}
                >
                  <LogOut size={13} />
                  تسجيل خروج
                </button>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Completed */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="rounded-2xl border border-border bg-card overflow-hidden"
      >
        <div className="px-5 py-3 border-b border-border">
          <h3 className="font-semibold text-foreground text-sm">سجل الحضور اليوم ({completedVisits.length})</h3>
        </div>
        <div className="divide-y divide-border">
          {completedVisits.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">لا يوجد زيارات مكتملة اليوم</p>
          )}
          {completedVisits.slice(0, 10).map((a, i) => (
            <div key={a.id ?? i} className="flex items-center justify-between px-5 py-3">
              <div className="flex items-center gap-3">
                <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground shrink-0">
                  {a.member_name?.[0] ?? '؟'}
                </div>
                <p className="text-sm text-foreground">{a.member_name ?? String(a.member ?? 'عضو')}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">
                  {new Date(a.check_in_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })} â†گ{' '}
                  {new Date(a.check_out_at!).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                </p>
                {a.duration_minutes != null && (
                  <p className="text-[11px] text-muted-foreground">{a.duration_minutes} دقيقة</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );}