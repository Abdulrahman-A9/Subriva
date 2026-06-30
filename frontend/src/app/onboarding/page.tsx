'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Building2, Upload, Users, CheckCircle2, ArrowLeft, ArrowRight,
  Dumbbell, Camera, UserPlus, Rocket, X, Check, Phone,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

/* ─── schemas ─── */
const gymSchema = z.object({
  gymName: z.string().min(3, 'الاسم يجب أن يكون ٣ أحرف على الأقل'),
  city: z.string().min(2, 'أدخل اسم المدينة'),
  phone: z.string().regex(/^05\d{8}$/, 'رقم الجوال يجب أن يبدأ بـ 05'),
  type: z.enum(['gym', 'studio', 'academy', 'club']),
});
type GymForm = z.infer<typeof gymSchema>;

const staffSchema = z.object({
  name: z.string().min(2, 'الاسم مطلوب'),
  email: z.string().email('بريد إلكتروني غير صالح'),
  role: z.enum(['manager', 'trainer', 'receptionist']),
});
type StaffForm = z.infer<typeof staffSchema>;

/* ─── constants ─── */
const STEPS = [
  { label: 'معلومات النادي', icon: Building2 },
  { label: 'شعار النادي',    icon: Camera },
  { label: 'إضافة موظف',    icon: UserPlus },
  { label: 'جاهز للانطلاق', icon: Rocket },
];

const GYM_TYPES = [
  { value: 'gym',     label: 'نادي رياضي',      icon: Dumbbell },
  { value: 'studio',  label: 'ستوديو',           icon: Dumbbell },
  { value: 'academy', label: 'أكاديمية تدريب',   icon: Dumbbell },
  { value: 'club',    label: 'مركز لياقة',       icon: Dumbbell },
];

const CITIES = ['الرياض', 'جدة', 'مكة المكرمة', 'المدينة المنورة', 'الدمام', 'الخبر', 'أبها', 'تبوك', 'بريدة', 'حائل'];

const ROLES_AR: Record<string, string> = {
  manager: 'مدير',
  trainer: 'مدرب',
  receptionist: 'موظف استقبال',
};

/* ─── helpers ─── */
const input = 'w-full rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-bg)] px-4 py-3 text-sm text-[color:var(--lp-txt)] placeholder-[color:var(--lp-txt30)] outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all';
const err  = 'mt-1 text-xs text-red-400';

/* ─── slide variants ─── */
const slide = {
  initial: (dir: number) => ({ opacity: 0, x: dir > 0 ? 60 : -60 }),
  animate: { opacity: 1, x: 0 },
  exit:    (dir: number) => ({ opacity: 0, x: dir > 0 ? -60 : 60 }),
};

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [staffAdded, setStaffAdded] = useState(false);
  const [completing, setCompleting] = useState(false);

  /* ─── forms ─── */
  const gymForm = useForm<GymForm>({
    resolver: zodResolver(gymSchema),
    defaultValues: { gymName: '', city: '', phone: '', type: 'gym' },
  });

  const staffForm = useForm<StaffForm>({
    resolver: zodResolver(staffSchema),
    defaultValues: { name: '', email: '', role: 'manager' },
  });

  /* ─── navigation ─── */
  function goNext() { setDir(1); setStep(s => s + 1); }
  function goBack() { setDir(-1); setStep(s => s - 1); }
  function skip()   { setDir(1); setStep(s => s + 1); }

  async function handleGymNext(data: GymForm) { void data; goNext(); }

  async function handleStaffNext(data: StaffForm) {
    void data;
    setStaffAdded(true);
    goNext();
  }

  async function handleComplete() {
    setCompleting(true);
    await new Promise(r => setTimeout(r, 1400));
    router.push('/dashboard');
  }

  /* ─── logo upload ─── */
  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setLogoPreview(url);
  }

  const gymName = gymForm.watch('gymName') || 'ناديك';

  /* ─── step panels ─── */
  function StepGymInfo() {
    const { register, formState: { errors }, handleSubmit } = gymForm;
    return (
      <form onSubmit={handleSubmit(handleGymNext)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-[color:var(--lp-txt70)] mb-1.5">اسم النادي *</label>
          <input {...register('gymName')} placeholder="مثال: نادي الفجر" className={input} />
          {errors.gymName && <p className={err}>{errors.gymName.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-[color:var(--lp-txt70)] mb-1.5">نوع النادي *</label>
          <div className="grid grid-cols-2 gap-2">
            {GYM_TYPES.map(t => (
              <label key={t.value} className="cursor-pointer">
                <input type="radio" value={t.value} {...register('type')} className="sr-only peer" />
                <div className="flex items-center gap-2 rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-bg)] px-3 py-2.5 text-sm text-[color:var(--lp-txt60)] transition-all peer-checked:border-violet-500 peer-checked:bg-violet-500/10 peer-checked:text-violet-300">
                  <Dumbbell size={14} /> {t.label}
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-[color:var(--lp-txt70)] mb-1.5">المدينة *</label>
            <select {...register('city')} className={input}>
              <option value="">اختر...</option>
              {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            {errors.city && <p className={err}>{errors.city.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-[color:var(--lp-txt70)] mb-1.5">رقم الجوال *</label>
            <input {...register('phone')} placeholder="05XXXXXXXX" className={input} dir="ltr" />
            {errors.phone && <p className={err}>{errors.phone.message}</p>}
          </div>
        </div>

        <button type="submit" className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 py-3 text-sm font-bold text-white transition-all hover:opacity-90 active:scale-[0.98] mt-2">
          التالي <ArrowLeft size={15} />
        </button>
      </form>
    );
  }

  function StepLogo() {
    return (
      <div className="space-y-5">
        <div className="flex flex-col items-center">
          {logoPreview ? (
            <div className="relative mb-4">
              <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-violet-500/50">
                <Image src={logoPreview} alt="logo" width={112} height={112} className="object-cover w-full h-full" />
              </div>
              <button
                onClick={() => setLogoPreview(null)}
                className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <div className="w-28 h-28 rounded-2xl border-2 border-dashed border-[color:var(--lp-border)] bg-[var(--lp-bg)] flex flex-col items-center justify-center text-[color:var(--lp-txt30)] mb-4">
              <Camera size={28} className="mb-1" />
              <span className="text-xs">شعار النادي</span>
            </div>
          )}
          <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/10 px-4 py-2 text-sm text-violet-300 hover:bg-violet-500/20 transition-all">
            <Upload size={14} />
            {logoPreview ? 'تغيير الشعار' : 'رفع الشعار'}
            <input type="file" accept="image/*" onChange={handleLogoChange} className="sr-only" />
          </label>
        </div>

        <div className="rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-bg)] p-3 text-xs text-[color:var(--lp-txt40)] space-y-1">
          <p>• صيغ مدعومة: PNG, JPG, SVG, WebP</p>
          <p>• الحجم الموصى به: ٢٠٠×٢٠٠ بكسل على الأقل</p>
          <p>• الحد الأقصى للحجم: ٢ ميجابايت</p>
        </div>

        <div className="flex gap-3">
          <button onClick={skip} className="flex-1 rounded-xl border border-[color:var(--lp-border)] py-3 text-sm text-[color:var(--lp-txt50)] hover:text-[color:var(--lp-txt)] hover:border-[color:var(--lp-border-m)] transition-all">
            تخطي الآن
          </button>
          <button onClick={goNext} className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 py-3 text-sm font-bold text-white transition-all hover:opacity-90 active:scale-[0.98]">
            التالي <ArrowLeft size={15} />
          </button>
        </div>
      </div>
    );
  }

  function StepStaff() {
    const { register, formState: { errors }, handleSubmit } = staffForm;
    return (
      <form onSubmit={handleSubmit(handleStaffNext)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-[color:var(--lp-txt70)] mb-1.5">الاسم الكامل *</label>
          <input {...register('name')} placeholder="مثال: محمد العتيبي" className={input} />
          {errors.name && <p className={err}>{errors.name.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-[color:var(--lp-txt70)] mb-1.5">البريد الإلكتروني *</label>
          <input {...register('email')} placeholder="example@gym.sa" className={input} dir="ltr" />
          {errors.email && <p className={err}>{errors.email.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-[color:var(--lp-txt70)] mb-1.5">الدور الوظيفي *</label>
          <div className="grid grid-cols-3 gap-2">
            {(['manager', 'trainer', 'receptionist'] as const).map(r => (
              <label key={r} className="cursor-pointer">
                <input type="radio" value={r} {...register('role')} className="sr-only peer" />
                <div className="text-center rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-bg)] px-2 py-2.5 text-xs text-[color:var(--lp-txt60)] transition-all peer-checked:border-violet-500 peer-checked:bg-violet-500/10 peer-checked:text-violet-300">
                  {ROLES_AR[r]}
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={skip} className="flex-1 rounded-xl border border-[color:var(--lp-border)] py-3 text-sm text-[color:var(--lp-txt50)] hover:text-[color:var(--lp-txt)] transition-all">
            تخطي الآن
          </button>
          <button type="submit" className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 py-3 text-sm font-bold text-white transition-all hover:opacity-90 active:scale-[0.98]">
            إضافة وتابع <ArrowLeft size={15} />
          </button>
        </div>
      </form>
    );
  }

  function StepDone() {
    return (
      <div className="text-center space-y-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
          className="mx-auto w-24 h-24 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-600/20 border border-emerald-500/30 flex items-center justify-center"
        >
          <CheckCircle2 size={44} className="text-emerald-400" />
        </motion.div>

        <div>
          <h2 className="text-2xl font-black text-[color:var(--lp-txt)] mb-2">كل شيء جاهز! 🎉</h2>
          <p className="text-sm text-[color:var(--lp-txt50)]">منصة {gymName} جاهزة للانطلاق</p>
        </div>

        {/* Summary */}
        <div className="rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-bg)] p-4 text-right space-y-2.5">
          <CheckItem label="نادي مفعّل مع لوحة تحكم كاملة" />
          <CheckItem label="١٤ يوم تجريبي مجاني فعّال" />
          <CheckItem label="قسم الأعضاء جاهز للاستخدام" />
          <CheckItem label="الفوترة والاشتراكات مفعّلة" />
          {staffAdded && <CheckItem label="تمت دعوة الموظف عبر البريد" />}
        </div>

        <button
          onClick={handleComplete}
          disabled={completing}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 py-3.5 text-base font-bold text-white transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
        >
          {completing ? (
            <>
              <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              جاري التحميل...
            </>
          ) : (
            <>
              <Rocket size={16} />
              انطلق للوحة التحكم
            </>
          )}
        </button>
      </div>
    );
  }

  const panels = [<StepGymInfo key={0} />, <StepLogo key={1} />, <StepStaff key={2} />, <StepDone key={3} />];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden" dir="rtl">
      {/* BG orbs */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-b from-violet-700/10 to-transparent blur-3xl pointer-events-none" />

      {/* Logo wordmark */}
      <Link href="/" className="mb-8 text-xl font-black tracking-tight">
        <span className="text-violet-400">SUB</span><span className="text-[color:var(--lp-txt)]">RIVE</span>
      </Link>

      <div className="w-full max-w-lg">
        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex justify-between text-xs text-[color:var(--lp-txt40)] mb-3 px-1">
            <span>الإعداد الأولي</span>
            <span>{step + 1} / {STEPS.length}</span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--lp-surface)] overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-l from-violet-500 to-indigo-500"
              animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
              transition={{ duration: 0.4, ease: 'easeInOut' }}
            />
          </div>

          {/* Step indicators */}
          <div className="flex justify-between mt-3">
            {STEPS.map((s, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <motion.div
                  animate={{
                    scale: i === step ? 1.15 : 1,
                    backgroundColor: i < step ? 'rgb(139,92,246)' : i === step ? 'rgb(124,58,237)' : undefined,
                  }}
                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors ${
                    i < step
                      ? 'border-violet-500 bg-violet-500'
                      : i === step
                        ? 'border-violet-500 bg-violet-600'
                        : 'border-[color:var(--lp-border)] bg-[var(--lp-bg)]'
                  }`}
                >
                  {i < step ? (
                    <Check size={13} className="text-white" />
                  ) : (
                    <s.icon size={13} className={i === step ? 'text-white' : 'text-[color:var(--lp-txt30)]'} />
                  )}
                </motion.div>
                <span className={`text-[10px] ${i === step ? 'text-violet-300' : 'text-[color:var(--lp-txt30)]'}`}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] p-7 shadow-2xl shadow-black/30 overflow-hidden">
          {/* Step header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-1">
              {step > 0 && (
                <button onClick={goBack} className="text-[color:var(--lp-txt40)] hover:text-[color:var(--lp-txt)] transition-colors">
                  <ArrowRight size={18} />
                </button>
              )}
              <h2 className="text-lg font-bold text-[color:var(--lp-txt)]">{STEPS[step].label}</h2>
            </div>
            <p className="text-sm text-[color:var(--lp-txt40)] pr-7">
              {step === 0 && 'أخبرنا بمعلومات ناديك الأساسية'}
              {step === 1 && 'أضف الشعار لتمييز ناديك (يمكنك تخطيها الآن)'}
              {step === 2 && 'أضف أول موظف واملأ فريقك (يمكنك تخطيها الآن)'}
              {step === 3 && 'إعداد المنصة اكتمل بنجاح، أنت على بُعد نقرة واحدة'}
            </p>
          </div>

          {/* Panel */}
          <div className="relative min-h-[280px]">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.div
                key={step}
                custom={dir}
                variants={slide}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.32, ease: [0.25, 0.46, 0.45, 0.94] }}
              >
                {panels[step]}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Skip all link */}
        {step < STEPS.length - 1 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-center text-xs text-[color:var(--lp-txt30)] mt-4"
          >
            <button
              onClick={() => { setDir(1); setStep(STEPS.length - 1); }}
              className="hover:text-[color:var(--lp-txt50)] transition-colors"
            >
              تخطي كل الخطوات والانتقال للوحة التحكم مباشرة
            </button>
          </motion.p>
        )}
      </div>
    </div>
  );
}

function CheckItem({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-[color:var(--lp-txt60)]">
      <CheckCircle2 size={14} className="text-emerald-400 flex-shrink-0" />
      {label}
    </div>
  );
}
