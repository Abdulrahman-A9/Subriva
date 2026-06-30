'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, LayoutDashboard, UserCog, UserRound, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/auth.store';
import { useTenantStore } from '@/stores/tenant.store';

const schema = z.object({
  email: z.string().email('بريد إلكتروني غير صالح'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
});
type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading, loginAsGuest, loginAsPlatformAdmin, loginAsStaff, loginAsMember } = useAuthStore();
  const { fetchTenant } = useTenantStore();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    try {
      const result = await login(data.email, data.password);

      if (result.requires2FA) {
        router.push(`/login/2fa?userId=${result.userId}`);
        return;
      }

      await fetchTenant();
      router.push('/dashboard');
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ?? 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
      toast.error(msg);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="card-hover rounded-2xl border border-border bg-card p-8 shadow-xl"
    >
      {/* Logo / Brand */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-foreground tracking-tight">
          أتلاس كور
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          تسجيل الدخول إلى حسابك
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {/* Email */}
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium text-foreground">
            البريد الإلكتروني
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            dir="ltr"
            placeholder="example@domain.com"
            {...register('email')}
            className={`w-full rounded-lg border px-4 py-2.5 text-sm bg-background text-foreground placeholder:text-muted-foreground outline-none transition-colors
              focus:ring-2 focus:ring-ring focus:border-transparent
              ${errors.email ? 'border-destructive' : 'border-border'}`}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-sm font-medium text-foreground">
            كلمة المرور
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              {...register('password')}
              className={`w-full rounded-lg border px-4 py-2.5 text-sm bg-background text-foreground placeholder:text-muted-foreground outline-none transition-colors
                focus:ring-2 focus:ring-ring focus:border-transparent pr-10
                ${errors.password ? 'border-destructive' : 'border-border'}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              className="absolute inset-y-0 left-0 flex items-center px-3 text-muted-foreground hover:text-foreground transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs text-destructive">{errors.password.message}</p>
          )}
          <div className="flex justify-start">
            <Link href="/forgot-password" className="text-xs text-primary hover:underline">
              نسيت كلمة المرور؟
            </Link>
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground
            hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading && <Loader2 size={16} className="animate-spin" />}
          {isLoading ? 'جارٍ تسجيل الدخول...' : 'تسجيل الدخول'}
        </button>
      </form>
      {/* Divider */}
      <div className="my-5 flex items-center gap-3">
        <div className="flex-1 h-px bg-border" />
        <span className="text-xs text-muted-foreground">وضع العرض التجريبي</span>
        <div className="flex-1 h-px bg-border" />
      </div>

      {/* Demo role buttons */}
      <div className="grid grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => { loginAsPlatformAdmin(); router.push('/platform'); }}
          className="flex flex-col items-center gap-1.5 rounded-xl border-2 border-amber-300/50 dark:border-amber-700/40 bg-amber-50/60 dark:bg-amber-950/20 px-2 py-3 text-center hover:bg-amber-100/80 dark:hover:bg-amber-950/40 hover:border-amber-400 transition-all"
        >
          <ShieldCheck size={18} className="text-amber-600 dark:text-amber-400" />
          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 leading-tight">مدير</span>
          <span className="text-[10px] text-muted-foreground">المنصة</span>
        </button>
        <button
          type="button"
          onClick={() => { loginAsGuest(); fetchTenant(); router.push('/dashboard'); }}
          className="flex flex-col items-center gap-1.5 rounded-xl border-2 border-primary/30 bg-primary/5 px-2 py-3 text-center hover:bg-primary/10 hover:border-primary/60 transition-all"
        >
          <LayoutDashboard size={18} className="text-primary" />
          <span className="text-[11px] font-semibold text-primary leading-tight">مدير</span>
          <span className="text-[10px] text-muted-foreground">النادي</span>
        </button>
        <button
          type="button"
          onClick={() => { loginAsStaff(); fetchTenant(); router.push('/staff'); }}
          className="flex flex-col items-center gap-1.5 rounded-xl border-2 border-blue-300/50 dark:border-blue-700/40 bg-blue-50/60 dark:bg-blue-950/20 px-2 py-3 text-center hover:bg-blue-100/80 dark:hover:bg-blue-950/40 hover:border-blue-400 transition-all"
        >
          <UserCog size={18} className="text-blue-600 dark:text-blue-400" />
          <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 leading-tight">موظف</span>
          <span className="text-[10px] text-muted-foreground">مدرب</span>
        </button>
        <button
          type="button"
          onClick={() => { loginAsMember(); fetchTenant(); router.push('/portal'); }}
          className="flex flex-col items-center gap-1.5 rounded-xl border-2 border-purple-300/50 dark:border-purple-700/40 bg-purple-50/60 dark:bg-purple-950/20 px-2 py-3 text-center hover:bg-purple-100/80 dark:hover:bg-purple-950/40 hover:border-purple-400 transition-all"
        >
          <UserRound size={18} className="text-purple-600 dark:text-purple-400" />
          <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 leading-tight">عضو</span>
          <span className="text-[10px] text-muted-foreground">النادي</span>
        </button>
      </div>

      <p className="mt-3 text-center text-xs text-muted-foreground">
        وضع الضيف للعرض فقط — البيانات وهمية
      </p>

      <p className="mt-5 text-center text-xs text-muted-foreground">
        ليس لديك حساب؟{' '}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          إنشاء حساب جديد
        </Link>
      </p>
    </motion.div>
  );
}
