'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { UserCircle, Mail, Phone, CalendarDays, Lock, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { getInitials } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { MOCK_PORTAL_MEMBERSHIP, MOCK_PORTAL_STATS } from '@/lib/mock-data';

export default function PortalProfile() {
  const { user, isGuest, logout } = useAuthStore();
  const router = useRouter();
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');

  const { data: meData } = useQuery({
    queryKey: ['portal-me'],
    queryFn:  () => apiClient.members.me(),
    staleTime: 60_000,
    enabled: !isGuest,
  });

  const membership = isGuest ? MOCK_PORTAL_MEMBERSHIP : (meData?.active_membership ?? MOCK_PORTAL_MEMBERSHIP);
  const memberSince = isGuest
    ? new Date(MOCK_PORTAL_STATS.member_since).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long' })
    : meData?.stats?.member_since
    ? new Date(meData.stats.member_since).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long' })
    : '—';

  const changePasswordMutation = useMutation({
    mutationFn: () => apiClient.auth.changePassword(currentPwd, newPwd, newPwd),
    onSuccess: () => {
      toast.success('تم تغيير كلمة المرور بنجاح');
      setCurrentPwd(''); setNewPwd('');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'تعذر تغيير كلمة المرور');
    },
  });

  const handleChangePassword = () => {
    if (!currentPwd || !newPwd) { toast.error('يرجى تعبئة جميع الحقول'); return; }
    if (newPwd.length < 8) { toast.error('كلمة المرور يجب أن تكون 8 أحرف على الأقل'); return; }
    if (isGuest) { toast.info('في وضع العرض التجريبي — لا يمكن تغيير كلمة المرور'); return; }
    changePasswordMutation.mutate();
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const planName      = (membership as Record<string, unknown>).plan_name as string ?? '—';
  const daysRemaining = (membership as Record<string, unknown>).days_remaining as number ?? 0;
  const status        = (membership as Record<string, unknown>).status as string ?? 'INACTIVE';

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
          <UserCircle size={20} className="text-emerald-500" />
          حسابي
        </h1>
      </div>

      {/* Profile card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-border bg-card p-6"
      >
        <div className="flex flex-col items-center gap-3 pb-5 border-b border-border">
          <div className="h-20 w-20 rounded-full bg-emerald-600 flex items-center justify-center text-2xl font-bold text-white shadow-lg">
            {user ? getInitials(user.full_name) : 'طں'}
          </div>
          <div className="text-center">
            <h2 className="text-lg font-bold text-foreground">{user?.full_name}</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 font-medium">
              عضو النادي
            </span>
          </div>
        </div>
        <div className="mt-4 space-y-3">
          {[
            { icon: Mail, label: 'البريد الإلكتروني', value: user?.email },
            { icon: Phone, label: 'رقم الهاتف', value: user?.phone ?? '—' },
            { icon: CalendarDays, label: 'عضو منذ', value: memberSince },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3 rounded-xl bg-muted/40 px-4 py-3">
              <Icon size={16} className="text-muted-foreground shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-sm font-medium text-foreground">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Subscription summary */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="rounded-2xl border border-border bg-card p-5"
      >
        <h3 className="font-semibold text-sm text-foreground mb-3">الاشتراك الحالي</h3>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-foreground">{planName}</p>
            <p className="text-xs text-muted-foreground">{daysRemaining} يوم متبقي</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-sm font-medium">
            {status === 'ACTIVE' ? 'نشط' : 'منتهي'}
          </span>
        </div>
      </motion.div>

      {/* Change password */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="rounded-2xl border border-border bg-card p-5"
      >
        <h3 className="font-semibold text-sm text-foreground mb-4 flex items-center gap-2">
          <Lock size={15} className="text-muted-foreground" />
          تغيير كلمة المرور
        </h3>
        <div className="space-y-3">
          <input
            type="password"
            dir="rtl"
            value={currentPwd}
            onChange={e => setCurrentPwd(e.target.value)}
            placeholder="كلمة المرور الحالية"
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="password"
            dir="rtl"
            value={newPwd}
            onChange={e => setNewPwd(e.target.value)}
            placeholder="كلمة المرور الجديدة (8 أحرف على الأقل)"
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            onClick={handleChangePassword}
            disabled={changePasswordMutation.isPending}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            {changePasswordMutation.isPending
              ? <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              : 'حفظ كلمة المرور'
            }
          </button>
        </div>
      </motion.div>

      {/* Logout */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 hover:bg-destructive/20 py-3 text-sm font-semibold text-destructive transition-colors"
        >
          <LogOut size={16} />
          تسجيل الخروج
        </button>
      </motion.div>
    </div>
  );
}

