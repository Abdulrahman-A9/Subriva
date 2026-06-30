'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Loader2, ArrowRight, CheckCircle2, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api';

const schema = z.object({
  email: z.string().email('بريد إلكتروني غير صالح'),
});
type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [debugLink, setDebugLink] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const startCooldown = () => {
    setResendCooldown(60);
    const interval = setInterval(() => {
      setResendCooldown(c => {
        if (c <= 1) { clearInterval(interval); return 0; }
        return c - 1;
      });
    }, 1000);
  };

  const sendReset = async (email: string) => {
    setIsLoading(true);
    try {
      const res = await apiClient.auth.forgotPassword(email);
      if (res.debug?.reset_path) setDebugLink(res.debug.reset_path);
      setSubmittedEmail(email);
      setSent(true);
      startCooldown();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'حدث خطأ غير متوقع';
      // Show generic message anyway for security
      setSubmittedEmail(email);
      setSent(true);
      startCooldown();
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = async (data: FormData) => {
    await sendReset(data.email);
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    await sendReset(getValues('email') || submittedEmail);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="card-hover rounded-2xl border border-border bg-card p-8 shadow-xl"
    >
      <AnimatePresence mode="wait">
        {!sent ? (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -20 }}>
            {/* Header */}
            <div className="mb-7 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                <Mail size={24} className="text-primary" />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">نسيت كلمة المرور؟</h1>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-foreground">البريد الإلكتروني</label>
                <div className="relative">
                  <Mail size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="email"
                    dir="ltr"
                    autoComplete="email"
                    placeholder="example@gym.com"
                    {...register('email')}
                    className={cn(
                      'w-full rounded-lg border px-4 py-2.5 pr-9 text-sm bg-background text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:ring-2 focus:ring-ring focus:border-transparent',
                      errors.email ? 'border-destructive' : 'border-border',
                    )}
                  />
                </div>
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading && <Loader2 size={15} className="animate-spin" />}
                {isLoading ? 'جارٍ الإرسال...' : 'إرسال رابط الاسترداد'}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-muted-foreground">
              تذكّرت كلمة المرور؟{' '}
              <Link href="/login" className="font-semibold text-primary hover:underline">
                تسجيل الدخول
              </Link>
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="success"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="text-center"
          >
            {/* Success icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
              className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10"
            >
              <CheckCircle2 size={32} className="text-emerald-500" />
            </motion.div>

            <h2 className="text-xl font-bold text-foreground mb-2">تم الإرسال!</h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-1">
              أرسلنا رابط إعادة التعيين إلى
            </p>
            <p className="text-sm font-semibold text-foreground mb-6 dir-ltr" dir="ltr">
              {submittedEmail}
            </p>

            {/* Debug link — only shown in dev/DEBUG mode when backend returns it */}
            {debugLink && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4 mb-4 text-right">
                <p className="text-xs font-bold text-amber-700 dark:text-amber-400 mb-1">وضع التطوير — رابط الاسترداد:</p>
                <a
                  href={debugLink}
                  className="text-xs text-blue-600 dark:text-blue-400 underline break-all"
                  dir="ltr"
                >
                  {debugLink}
                </a>
              </div>
            )}

            <div className="rounded-xl bg-muted/50 border border-border p-4 text-xs text-muted-foreground text-right mb-6 space-y-1.5">
              <p className="font-semibold text-foreground text-sm mb-2">لم تستلم الرسالة؟</p>
              <p>• تحقق من مجلد البريد المزعج (Spam)</p>
              <p>• تأكد من صحة البريد الإلكتروني المُدخل</p>
              <p>• قد يستغرق الوصول دقيقتين</p>
            </div>

            <button
              onClick={handleResend}
              disabled={resendCooldown > 0 || isLoading}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-all disabled:opacity-50 disabled:cursor-not-allowed mb-4"
            >
              {isLoading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <RefreshCw size={15} className={resendCooldown > 0 ? '' : 'text-primary'} />
              )}
              {resendCooldown > 0 ? `إعادة الإرسال بعد ${resendCooldown}ث` : 'إعادة إرسال الرابط'}
            </button>

            <Link
              href="/login"
              className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowRight size={14} />
              العودة لتسجيل الدخول
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
