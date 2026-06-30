'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, CheckCircle2, Building2, User, Mail, Lock, Phone } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api';

const schema = z.object({
  gymName: z.string().min(2, 'اسم النادي يجب أن يكون حرفين على الأقل'),
  ownerName: z.string().min(2, 'الاسم يجب أن يكون حرفين على الأقل'),
  email: z.string().email('بريد إلكتروني غير صالح'),
  phone: z.string().min(9, 'رقم الهاتف غير صالح').optional().or(z.literal('')),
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

const plans = [
  { id: 'basic',   label: 'أساسية',   price: '١٩٩ ر.س', desc: 'للأندية الناشئة',   color: 'border-border hover:border-primary/50' },
  { id: 'pro',     label: 'احترافية', price: '٣٩٩ ر.س', desc: 'الأكثر شيوعاً',    color: 'border-primary ring-2 ring-primary/20', badge: true },
  { id: 'enterprise', label: 'مؤسسية', price: '٧٩٩ ر.س', desc: 'للأندية الكبرى', color: 'border-border hover:border-primary/50' },
];

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: '٨ أحرف على الأقل', ok: password.length >= 8 },
    { label: 'حرف كبير',          ok: /[A-Z]/.test(password) },
    { label: 'رقم',               ok: /[0-9]/.test(password) },
  ];
  const strength = checks.filter(c => c.ok).length;
  const colors = ['bg-destructive', 'bg-orange-500', 'bg-yellow-500', 'bg-emerald-500'];
  return password ? (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[0, 1, 2].map(i => (
          <div key={i} className={cn('h-1 flex-1 rounded-full transition-all duration-300', i < strength ? colors[strength] : 'bg-muted')} />
        ))}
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

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('pro');
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);

  const {
    register,
    handleSubmit,
    watch,
    trigger,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const password = watch('password', '');

  const goToStep2 = async () => {
    const valid = await trigger(['gymName', 'ownerName', 'email', 'phone']);
    if (valid) setStep(2);
  };

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      await apiClient.tenants.register({
        name:         data.gymName,
        owner_name:   data.ownerName,
        owner_email:  data.email,
        phone:        data.phone ?? '',
        password:     data.password,
        plan:         selectedPlan,
        industry:     'GYM',
      });
      toast.success('تم إنشاء حسابك بنجاح! جارى التحقق من بريدك الإلكتروني...');
      setTimeout(() => router.push('/login'), 2000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'حدث خطأ غير متوقع';
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="card-hover rounded-2xl border border-border bg-card p-8 shadow-xl"
    >
      {/* Header */}
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-foreground tracking-tight">إنشاء حساب جديد</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">أنشئ حساب ناديك وابدأ في ٣٠ ثانية</p>
      </div>

      {/* Step indicators */}
      <div className="flex items-center gap-2 mb-7">
        {[1, 2].map((s, i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div className={cn(
              'h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-all shrink-0',
              step >= s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
            )}>
              {step > s ? <CheckCircle2 size={14} /> : s}
            </div>
            <span className={cn('text-xs font-medium', step >= s ? 'text-foreground' : 'text-muted-foreground')}>
              {s === 1 ? 'بيانات النادي' : 'كلمة المرور والباقة'}
            </span>
            {i === 0 && <div className={cn('flex-1 h-px transition-all', step > 1 ? 'bg-primary' : 'bg-border')} />}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {step === 1 && (
          <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            {/* Gym Name */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">اسم النادي</label>
              <div className="relative">
                <Building2 size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="نادي الأبطال الرياضي"
                  {...register('gymName')}
                  className={cn(
                    'w-full rounded-lg border px-4 py-2.5 pr-9 text-sm bg-background text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:ring-2 focus:ring-ring focus:border-transparent',
                    errors.gymName ? 'border-destructive' : 'border-border',
                  )}
                />
              </div>
              {errors.gymName && <p className="text-xs text-destructive">{errors.gymName.message}</p>}
            </div>

            {/* Owner Name */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">اسم المالك</label>
              <div className="relative">
                <User size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="أحمد محمد"
                  {...register('ownerName')}
                  className={cn(
                    'w-full rounded-lg border px-4 py-2.5 pr-9 text-sm bg-background text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:ring-2 focus:ring-ring focus:border-transparent',
                    errors.ownerName ? 'border-destructive' : 'border-border',
                  )}
                />
              </div>
              {errors.ownerName && <p className="text-xs text-destructive">{errors.ownerName.message}</p>}
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">البريد الإلكتروني</label>
              <div className="relative">
                <Mail size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="email"
                  dir="ltr"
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

            {/* Phone (optional) */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">
                رقم الهاتف <span className="text-muted-foreground text-xs">(اختياري)</span>
              </label>
              <div className="relative">
                <Phone size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="tel"
                  dir="ltr"
                  placeholder="+966 5X XXX XXXX"
                  {...register('phone')}
                  className={cn(
                    'w-full rounded-lg border px-4 py-2.5 pr-9 text-sm bg-background text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:ring-2 focus:ring-ring focus:border-transparent',
                    errors.phone ? 'border-destructive' : 'border-border',
                  )}
                />
              </div>
              {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
            </div>

            <button
              type="button"
              onClick={goToStep2}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 active:scale-[0.98] transition-all mt-2"
            >
              التالي — اختيار الباقة
            </button>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
            {/* Plans */}
            <div>
              <p className="text-sm font-medium text-foreground mb-3">اختر باقتك</p>
              <div className="grid grid-cols-3 gap-2">
                {plans.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPlan(p.id)}
                    className={cn(
                      'relative rounded-xl border-2 p-3 text-center transition-all',
                      selectedPlan === p.id ? 'border-primary bg-primary/5 ring-2 ring-primary/20' : 'border-border hover:border-primary/40 bg-background',
                    )}
                  >
                    {p.badge && (
                      <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] font-bold bg-primary text-primary-foreground px-2 py-0.5 rounded-full whitespace-nowrap">
                        الأفضل
                      </span>
                    )}
                    <p className="text-xs font-bold text-foreground">{p.label}</p>
                    <p className="text-[11px] font-semibold text-primary mt-0.5">{p.price}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{p.desc}</p>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground mt-2 text-center">تجربة مجانية ٣٠ يوماً — لا حاجة لبطاقة ائتمان</p>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">كلمة المرور</label>
              <div className="relative">
                <Lock size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  {...register('password')}
                  className={cn(
                    'w-full rounded-lg border px-4 py-2.5 pr-9 text-sm bg-background text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:ring-2 focus:ring-ring focus:border-transparent',
                    errors.password ? 'border-destructive' : 'border-border',
                  )}
                />
                <button type="button" onClick={() => setShowPassword(p => !p)} className="absolute inset-y-0 left-0 flex items-center px-3 text-muted-foreground hover:text-foreground" tabIndex={-1}>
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
                  {...register('confirmPassword')}
                  className={cn(
                    'w-full rounded-lg border px-4 py-2.5 pr-9 text-sm bg-background text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:ring-2 focus:ring-ring focus:border-transparent',
                    errors.confirmPassword ? 'border-destructive' : 'border-border',
                  )}
                />
                <button type="button" onClick={() => setShowConfirm(p => !p)} className="absolute inset-y-0 left-0 flex items-center px-3 text-muted-foreground hover:text-foreground" tabIndex={-1}>
                  {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex-1 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-all"
              >
                رجوع
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading && <Loader2 size={15} className="animate-spin" />}
                {isLoading ? 'جارٍ الإنشاء...' : 'إنشاء الحساب'}
              </button>
            </div>
          </motion.div>
        )}
      </form>

      <p className="mt-5 text-center text-xs text-muted-foreground">
        لديك حساب بالفعل؟{' '}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          تسجيل الدخول
        </Link>
      </p>
    </motion.div>
  );
}
