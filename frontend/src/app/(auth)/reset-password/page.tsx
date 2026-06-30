'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Loader2, Lock, CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api';

const schema = z.object({
  password: z
    .string()
    .min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل')
    .regex(/[A-Z]/, 'يجب أن تحتوي على حرف كبير')
    .regex(/[0-9]/, 'يجب أن تحتوي على رقم'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, {
  message: 'كلمتا المرور غير متطابقتين',
  path: ['confirmPassword'],
});

type FormData = z.infer<typeof schema>;

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: '٨ أحرف على الأقل', ok: password.length >= 8 },
    { label: 'حرف كبير',          ok: /[A-Z]/.test(password) },
    { label: 'رقم',               ok: /[0-9]/.test(password) },
  ];
  const strength = checks.filter(c => c.ok).length;
  const barColors = ['bg-destructive', 'bg-orange-500', 'bg-yellow-500', 'bg-emerald-500'];
  const labels = ['', 'ضعيفة', 'متوسطة', 'قوية'];

  return password ? (
    <div className="mt-2 space-y-1.5">
      <div className="flex items-center gap-2">
        <div className="flex gap-1 flex-1">
          {[0, 1, 2].map(i => (
            <div key={i} className={cn('h-1.5 flex-1 rounded-full transition-all duration-300', i < strength ? barColors[strength] : 'bg-muted')} />
          ))}
        </div>
        <span className={cn('text-[11px] font-semibold', strength === 3 ? 'text-emerald-500' : strength === 2 ? 'text-yellow-500' : 'text-orange-500')}>
          {labels[strength]}
        </span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5">
        {checks.map(c => (
          <span key={c.label} className={cn('text-[11px] flex items-center gap-0.5', c.ok ? 'text-emerald-500' : 'text-muted-foreground')}>
            <CheckCircle2 size={11} className={c.ok ? 'text-emerald-500' : 'text-muted-foreground/40'} />
            {c.label}
          </span>
        ))}
      </div>
    </div>
  ) : null;
}

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const uid   = searchParams.get('uid');
  const token = searchParams.get('token');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const password = watch('password', '');

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      await apiClient.auth.resetPassword(uid!, token!, data.password);
      setDone(true);
      setTimeout(() => router.push('/login'), 3000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'الرابط منتهي الصلاحية أو غير صحيح';
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Invalid / missing token
  if (!token || !uid) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-hover rounded-2xl border border-border bg-card p-8 shadow-xl text-center"
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10">
          <ShieldCheck size={24} className="text-destructive" />
        </div>
        <h2 className="text-xl font-bold text-foreground mb-2">رابط غير صالح</h2>
        <p className="text-sm text-muted-foreground mb-6">
          هذا الرابط منتهي الصلاحية أو غير صحيح. يرجى طلب رابط جديد.
        </p>
        <Link
          href="/forgot-password"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all"
        >
          طلب رابط جديد
        </Link>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="card-hover rounded-2xl border border-border bg-card p-8 shadow-xl"
    >
      <AnimatePresence mode="wait">
        {!done ? (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -20 }}>
            {/* Header */}
            <div className="mb-7 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                <Lock size={24} className="text-primary" />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">تعيين كلمة مرور جديدة</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                اختر كلمة مرور قوية لحماية حسابك
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              {/* New Password */}
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-foreground">كلمة المرور الجديدة</label>
                <div className="relative">
                  <Lock size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    {...register('password')}
                    className={cn(
                      'w-full rounded-lg border px-4 py-2.5 pr-9 text-sm bg-background text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:ring-2 focus:ring-ring focus:border-transparent',
                      errors.password ? 'border-destructive' : 'border-border',
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    className="absolute inset-y-0 left-0 flex items-center px-3 text-muted-foreground hover:text-foreground transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <PasswordStrength password={password} />
                {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-foreground">تأكيد كلمة المرور</label>
                <div className="relative">
                  <Lock size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    {...register('confirmPassword')}
                    className={cn(
                      'w-full rounded-lg border px-4 py-2.5 pr-9 text-sm bg-background text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:ring-2 focus:ring-ring focus:border-transparent',
                      errors.confirmPassword ? 'border-destructive' : 'border-border',
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(p => !p)}
                    className="absolute inset-y-0 left-0 flex items-center px-3 text-muted-foreground hover:text-foreground transition-colors"
                    tabIndex={-1}
                  >
                    {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              >
                {isLoading && <Loader2 size={15} className="animate-spin" />}
                {isLoading ? 'جارٍ الحفظ...' : 'حفظ كلمة المرور الجديدة'}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-muted-foreground">
              <Link href="/login" className="flex items-center justify-center gap-1 hover:text-foreground transition-colors">
                <ArrowRight size={12} /> العودة لتسجيل الدخول
              </Link>
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-4"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
              className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10"
            >
              <CheckCircle2 size={36} className="text-emerald-500" />
            </motion.div>

            <h2 className="text-xl font-bold text-foreground mb-2">تم التغيير بنجاح!</h2>
            <p className="text-sm text-muted-foreground mb-6">
              تم تعيين كلمة مرورك الجديدة. سيتم تحويلك لتسجيل الدخول تلقائياً خلال ثوانٍ...
            </p>

            <div className="flex justify-center gap-1 mb-6">
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  className="h-1.5 w-6 rounded-full bg-emerald-500"
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1, delay: i * 0.2, repeat: Infinity }}
                />
              ))}
            </div>

            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all"
            >
              تسجيل الدخول الآن
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="card-hover rounded-2xl border border-border bg-card p-8 shadow-xl flex items-center justify-center min-h-[300px]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}
