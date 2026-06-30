'use client';

import { useRef, useState } from 'react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Phone, Mail, MessageCircle, Clock, CheckCircle2,
  Zap, Building2, Users, Calendar, Loader2, ArrowLeft,
} from 'lucide-react';
import Link from 'next/link';
import { MarketingHeader } from '@/components/marketing/header';
import { MarketingFooter } from '@/components/marketing/footer';

/* ─── Schema ──────────────────────────────────────────────────────────────── */
const schema = z.object({
  name:    z.string().min(2, 'الاسم مطلوب'),
  gym:     z.string().min(2, 'اسم النادي مطلوب'),
  phone:   z.string().min(9, 'رقم جوال غير صالح'),
  email:   z.string().email('بريد إلكتروني غير صالح'),
  members: z.string().min(1, 'اختر نطاق الأعضاء'),
  type:    z.string().min(1, 'اختر نوع الطلب'),
  message: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

/* ─── Animation helper ───────────────────────────────────────────────────── */
function FadeUp({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 35 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.65, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={className}>
      {children}
    </motion.div>
  );
}

/* ─── Contact cards ──────────────────────────────────────────────────────── */
const CHANNELS = [
  {
    icon: Phone, gradient: 'from-emerald-500 to-teal-600', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20',
    title: 'واتساب', subtitle: 'رد خلال ساعة', value: '+966 50 000 0000',
    href: 'https://wa.me/966500000000',
  },
  {
    icon: Mail, gradient: 'from-blue-500 to-indigo-600', bg: 'bg-blue-500/10', border: 'border-blue-500/20',
    title: 'البريد الإلكتروني', subtitle: 'رد خلال ٢٤ ساعة', value: 'hello@subrive.app',
    href: 'mailto:hello@subrive.app',
  },
  {
    icon: MessageCircle, gradient: 'from-violet-500 to-purple-600', bg: 'bg-violet-500/10', border: 'border-violet-500/20',
    title: 'دردشة مباشرة', subtitle: 'متاح ٩ص – ٦م', value: 'ابدأ محادثة',
    href: '#chat',
  },
];

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(_data: FormData) {
    setLoading(true);
    await new Promise(r => setTimeout(r, 1500)); // simulate API call
    setLoading(false);
    setSubmitted(true);
  }

  return (
    <div className="min-h-screen bg-[var(--lp-bg)] text-[color:var(--lp-txt)]" dir="rtl">
      <MarketingHeader />

      {/* ── Hero ── */}
      <section className="pt-28 pb-12 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-gradient-to-b from-violet-700/12 to-transparent blur-3xl" />
        </div>
        <FadeUp className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-sm text-violet-300 mb-5">
            <MessageCircle size={14} /> تواصل مع فريقنا
          </div>
          <h1 className="text-5xl sm:text-6xl font-black mb-4">
            كيف نقدر <span className="bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">نساعدك؟</span>
          </h1>
          <p className="text-[color:var(--lp-txt50)] text-xl max-w-xl mx-auto">
            فريقنا جاهز للإجابة على أسئلتك وتهيئة ناديك في أسرع وقت.
          </p>
        </FadeUp>
      </section>

      {/* ── Channels ── */}
      <section className="pb-14 px-6">
        <div className="mx-auto max-w-4xl">
          <div className="grid sm:grid-cols-3 gap-5">
            {CHANNELS.map((ch, i) => (
              <FadeUp key={i} delay={i * 0.1}>
                <a href={ch.href} target={ch.href.startsWith('http') ? '_blank' : undefined}
                  className={`flex flex-col items-center text-center gap-3 p-6 rounded-2xl border ${ch.border} ${ch.bg} hover:scale-[1.02] transition-transform`}>
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${ch.gradient} flex items-center justify-center shadow-lg`}>
                    <ch.icon size={22} className="text-white" />
                  </div>
                  <div>
                    <p className="font-bold text-[color:var(--lp-txt)]">{ch.title}</p>
                    <p className="text-xs text-[color:var(--lp-txt40)] mt-0.5">{ch.subtitle}</p>
                    <p className="text-sm text-[color:var(--lp-txt60)] mt-1 font-medium">{ch.value}</p>
                  </div>
                </a>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ── Main Form + Info ── */}
      <section className="py-10 px-6 pb-24">
        <div className="mx-auto max-w-5xl grid lg:grid-cols-5 gap-10">

          {/* Info sidebar */}
          <FadeUp delay={0.1} className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-2xl font-black mb-2">احجز عرضاً تجريبياً</h2>
              <p className="text-[color:var(--lp-txt50)] text-sm leading-relaxed">
                خبير منتجاتنا سيشرح لك كيف تعمل المنصة وكيف تحل مشكلات ناديك تحديداً.
              </p>
            </div>

            <div className="space-y-4">
              {[
                { icon: Clock,    text: 'مدة الجلسة ٣٠–٤٥ دقيقة' },
                { icon: Users,    text: 'عرض مباشر مخصص لناديك' },
                { icon: Calendar, text: 'تحديد موعد يناسبك' },
                { icon: Zap,      text: 'إعداد فوري بعد الموافقة' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 text-sm text-[color:var(--lp-txt60)]">
                  <div className="w-8 h-8 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center flex-shrink-0">
                    <item.icon size={15} className="text-violet-400" />
                  </div>
                  {item.text}
                </div>
              ))}
            </div>

            {/* Social proof */}
            <div className="rounded-2xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] p-5 space-y-3">
              {[
                { avatar: 'أ', name: 'أحمد الزهراني', gym: 'نادي الفجر', text: 'الإعداد أخذ أقل من ساعة ✓' },
                { avatar: 'س', name: 'سلمى المانع', gym: 'LeadyFit', text: 'دعم استثنائي بالعربي ✓' },
              ].map((t, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-white text-xs flex-shrink-0">
                    {t.avatar}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[color:var(--lp-txt70)] font-medium">{t.name}</span>
                    <span className="text-[color:var(--lp-txt40)] text-xs"> · {t.gym}</span>
                    <p className="text-emerald-400 text-xs">{t.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </FadeUp>

          {/* Form */}
          <FadeUp delay={0.2} className="lg:col-span-3">
            <div className="rounded-3xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] p-8">
              <AnimatePresence mode="wait">
                {submitted ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center text-center py-12 gap-5"
                  >
                    <motion.div
                      initial={{ scale: 0 }} animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                      className="w-20 h-20 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center"
                    >
                      <CheckCircle2 size={40} className="text-emerald-400" />
                    </motion.div>
                    <div>
                      <h3 className="text-2xl font-black mb-2">تم إرسال طلبك!</h3>
                      <p className="text-[color:var(--lp-txt50)] text-sm max-w-sm">
                        سيتواصل معك أحد أعضاء فريقنا خلال ٢٤ ساعة على رقمك أو بريدك الإلكتروني.
                      </p>
                    </div>
                    <Link href="/" className="flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300 transition-colors">
                      <ArrowLeft size={15} /> العودة للرئيسية
                    </Link>
                  </motion.div>
                ) : (
                  <motion.form key="form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    {/* Type selector */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-[color:var(--lp-txt50)] uppercase tracking-wide">نوع الطلب *</label>
                      <div className="grid grid-cols-2 gap-2">
                        {['طلب عرض تجريبي', 'استفسار عن الأسعار', 'دعم فني', 'شراكة تجارية'].map(opt => (
                          <label key={opt} className="cursor-pointer">
                            <input type="radio" value={opt} {...register('type')} className="sr-only peer" />
                            <div className="px-3 py-2 text-xs rounded-xl border border-[color:var(--lp-border)] text-center text-[color:var(--lp-txt60)] peer-checked:border-violet-500 peer-checked:bg-violet-500/10 peer-checked:text-violet-300 transition-all hover:border-[color:var(--lp-border-m)]">
                              {opt}
                            </div>
                          </label>
                        ))}
                      </div>
                      {errors.type && <p className="text-xs text-destructive">{errors.type.message}</p>}
                    </div>

                    {/* Fields */}
                    <div className="grid sm:grid-cols-2 gap-4">
                      {[
                        { label: 'اسمك الكريم *', name: 'name' as const, placeholder: 'محمد العتيبي', type: 'text' },
                        { label: 'اسم النادي *',   name: 'gym' as const,  placeholder: 'نادي الفجر',   type: 'text' },
                        { label: 'رقم الجوال *',   name: 'phone' as const, placeholder: '+966 5X XXX XXXX', type: 'tel' },
                        { label: 'البريد الإلكتروني *', name: 'email' as const, placeholder: 'info@gym.sa', type: 'email' },
                      ].map(field => (
                        <div key={field.name} className="space-y-1.5">
                          <label className="text-xs font-medium text-[color:var(--lp-txt50)]">{field.label}</label>
                          <input
                            type={field.type}
                            placeholder={field.placeholder}
                            {...register(field.name)}
                            className="w-full rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] px-4 py-3 text-sm text-[color:var(--lp-txt)] placeholder:text-[color:var(--lp-txt25)] focus:outline-none focus:ring-2 focus:ring-violet-500/40 transition-all"
                          />
                          {errors[field.name] && <p className="text-xs text-destructive">{errors[field.name]?.message}</p>}
                        </div>
                      ))}
                    </div>

                    {/* Members select */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[color:var(--lp-txt50)]">عدد الأعضاء التقريبي *</label>
                      <select {...register('members')}
                        className="w-full rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] px-4 py-3 text-sm text-[color:var(--lp-txt60)] focus:outline-none focus:ring-2 focus:ring-violet-500/40 transition-all">
                        <option value="">اختر...</option>
                        <option value="<100">أقل من ١٠٠ عضو</option>
                        <option value="100-300">١٠٠ – ٣٠٠ عضو</option>
                        <option value="300-500">٣٠٠ – ٥٠٠ عضو</option>
                        <option value=">500">أكثر من ٥٠٠ عضو</option>
                      </select>
                      {errors.members && <p className="text-xs text-destructive">{errors.members.message}</p>}
                    </div>

                    {/* Message */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[color:var(--lp-txt50)]">رسالتك (اختياري)</label>
                      <textarea rows={3} placeholder="أخبرنا عن احتياجات ناديك أو أي استفسار..."
                        {...register('message')}
                        className="w-full rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] px-4 py-3 text-sm text-[color:var(--lp-txt)] placeholder:text-[color:var(--lp-txt25)] focus:outline-none focus:ring-2 focus:ring-violet-500/40 transition-all resize-none" />
                    </div>

                    {/* Submit */}
                    <motion.button
                      type="submit"
                      disabled={loading}
                      whileHover={{ scale: loading ? 1 : 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold shadow-xl shadow-violet-500/30 disabled:opacity-70 transition-all"
                    >
                      {loading ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} fill="white" />}
                      {loading ? 'جارٍ الإرسال...' : 'أرسل الطلب الآن'}
                    </motion.button>

                    <p className="text-center text-xs text-[color:var(--lp-txt25)]">
                      بإرسال هذا النموذج توافق على{' '}
                      <Link href="/privacy" className="text-violet-400 hover:underline">سياسة الخصوصية</Link>
                    </p>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </FadeUp>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
