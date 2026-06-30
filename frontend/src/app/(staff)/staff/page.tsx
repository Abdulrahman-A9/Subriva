'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ScanLine, Users, CheckCircle2, Clock, ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { STAFF_ROLE_LABEL } from '@/lib/rbac';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { MOCK_ATTENDANCE, MOCK_MEMBERS } from '@/lib/mock-data';
import type { AttendanceRecord } from '@atlascore/shared';

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number | string; icon: React.ElementType; color: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border bg-card p-5 flex items-center gap-4"
    >
      <div className={cn('h-12 w-12 rounded-xl flex items-center justify-center shrink-0', color)}>
        <Icon size={22} className="text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </motion.div>
  );
}

export default function StaffHome() {
  const { user, isGuest } = useAuthStore();
  const [memberId, setMemberId] = useState('');
  const qc = useQueryClient();

  const staffRole = (user?.preferences?.staff_role as string) ?? 'TRAINER';
  const today = new Date().toISOString().slice(0, 10);

  // Real today's attendance
  const { data: todayAttData } = useQuery({
    queryKey: ['today-attendance', today],
    queryFn:  () => apiClient.members.attendanceList({ date: today, page_size: 200 }),
    staleTime: 20_000,
    refetchInterval: 30_000,
    enabled: !isGuest,
  });

  // Real active members count
  const { data: activeMembersData } = useQuery({
    queryKey: ['active-members-count'],
    queryFn:  () => apiClient.members.list({ status: 'ACTIVE', page_size: 1 }),
    staleTime: 60_000,
    enabled: !isGuest,
  });

  // Use real or mock data
  const todayAttendance: AttendanceRecord[] = isGuest
    ? (MOCK_ATTENDANCE as unknown as AttendanceRecord[]).slice(0, 8)
    : (todayAttData?.results ?? []);

  const activeNow    = todayAttendance.filter(a => !a.check_out_at).length;
  const totalToday   = isGuest ? MOCK_ATTENDANCE.length : (todayAttData?.pagination?.count ?? todayAttData?.results?.length ?? 0);
  const activeMembersCount = isGuest
    ? MOCK_MEMBERS.filter(m => m.status === 'ACTIVE').length
    : (activeMembersData?.pagination?.count ?? activeMembersData?.results?.length ?? 0);

  // Check-in mutation
  const checkInMutation = useMutation({
    mutationFn: (id: string) => apiClient.members.checkIn(id, 'MANUAL'),
    onSuccess: (record) => {
      toast.success('تم تسجيل الدخول بنجاح', {
        description: new Date(record.check_in_at).toLocaleTimeString('ar-SA'),
      });
      qc.invalidateQueries({ queryKey: ['today-attendance'] });
      qc.invalidateQueries({ queryKey: ['today-checkins'] });
      setMemberId('');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'تعذر تسجيل الدخول');
    },
  });

  const handleCheckin = () => {
    if (!memberId.trim()) { toast.error('أدخل رقم العضو أو رقم الهاتف'); return; }
    if (isGuest) {
      toast.success(`تم تسجيل دخول العضو رقم ${memberId} بنجاح`, { description: new Date().toLocaleTimeString('ar-SA') });
      setMemberId('');
      return;
    }
    checkInMutation.mutate(memberId.trim());
  };

  const loading = checkInMutation.isPending;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Greeting */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-foreground">
          مرحباً، {user?.full_name?.split(' ')[0]} ًں‘‹
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          {STAFF_ROLE_LABEL[staffRole] ?? staffRole} آ· {new Date().toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="إجمالي دخول اليوم" value={totalToday} icon={ScanLine} color="bg-blue-500" />
        <StatCard label="داخل النادي الآن" value={activeNow} icon={Users} color="bg-emerald-500" />
        <StatCard label="الأعضاء النشطون" value={activeMembersCount} icon={CheckCircle2} color="bg-violet-500" />
      </div>

      {/* Quick check-in */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="rounded-2xl border border-border bg-card p-6"
      >
        <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <ScanLine size={18} className="text-blue-500" />
          تسجيل حضور سريع
        </h2>
        <div className="flex gap-3">
          <input
            type="text"
            dir="rtl"
            value={memberId}
            onChange={e => setMemberId(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCheckin()}
            placeholder="رقم العضو أو رقم الهاتف..."
            className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleCheckin}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" /> : <ScanLine size={16} />}
            تسجيل دخول
          </button>
        </div>
      </motion.div>

      {/* Recent check-ins */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="rounded-2xl border border-border bg-card overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-semibold text-foreground flex items-center gap-2">
            <Clock size={16} className="text-muted-foreground" />
            آخر الحضور
          </h2>
          <a href="/staff/attendance" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
            عرض الكل <ChevronLeft size={14} />
          </a>
        </div>
        <div className="divide-y divide-border">
          {todayAttendance.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">لا توجد سجلات حضور اليوم</p>
          )}
          {todayAttendance.slice(0, 5).map((a, i) => (
            <div key={a.id ?? i} className="flex items-center justify-between px-6 py-3">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-xs font-bold text-blue-600">
                  {a.member_name?.[0] ?? '؟'}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{a.member_name ?? 'عضو'}</p>
                  <p className="text-xs text-muted-foreground">{new Date(a.check_in_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              </div>
              <span className={cn(
                'px-2 py-0.5 rounded-full text-[11px] font-medium',
                a.check_out_at ? 'bg-gray-100 dark:bg-gray-800 text-gray-500' : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600',
              )}>
                {a.check_out_at ? 'خرج' : 'داخل'}
              </span>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

