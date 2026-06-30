'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import Link from 'next/link';
import {
  Zap, Users, ScanLine, BarChart3, ShieldCheck, Smartphone,
  Clock, CheckCircle2, Star, ChevronRight, ArrowLeft,
  Building2, Dumbbell, Receipt, Bell, MessageCircle, Phone,
  Sparkles, TrendingUp, Globe, Lock, HeartHandshake,
  type LucideIcon,
} from 'lucide-react';
import { MarketingHeader } from '@/components/marketing/header';
import { MarketingFooter } from '@/components/marketing/footer';
import { NewsSection } from '@/components/marketing/news-section';
import { AnnouncementsCarousel } from '@/components/marketing/announcements-carousel';
import { PartnersStrip } from '@/components/marketing/partners-strip';
import { usePlatformContent } from '@/stores/platform-content.store';

// ── Icon resolver ──────────────────────────────────────────────────────────────
const ICON_MAP: Record<string, LucideIcon> = {
  Users, ScanLine, BarChart3, ShieldCheck, Smartphone,
  Building2, Dumbbell, Receipt, Bell, Zap, Globe, Lock, TrendingUp,
};
function resolveIcon(name: string): LucideIcon {
  return ICON_MAP[name] ?? Zap;
}

// ── Animation helpers ──────────────────────────────────────────────────────────

function FadeUp({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0 }}
      animate={inView ? { opacity: 1 } : {}}
      transition={{ duration: 0.8, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function SlideIn({ children, delay = 0, direction = 'left', className = '' }: { children: React.ReactNode; delay?: number; direction?: 'left' | 'right'; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: direction === 'left' ? -50 : 50 }}
      animate={inView ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.7, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ── Data ───────────────────────────────────────────────────────────────────────

const FEATURES = [
  { icon: Users,       color: 'from-violet-500 to-purple-600',   shadow: 'shadow-violet-500/25', title: 'إدارة الأعضاء', desc: 'سجّل أعضاءك، تابع اشتراكاتهم، وأرسل تنبيهات التجديد تلقائياً.' },
  { icon: ScanLine,    color: 'from-cyan-500 to-blue-600',        shadow: 'shadow-cyan-500/25',   title: 'تسجيل الحضور', desc: 'حضور لحظي بـ QR Code أو RFID مع تقارير يومية وأسبوعية وشهرية.' },
  { icon: Receipt,     color: 'from-emerald-500 to-teal-600',     shadow: 'shadow-emerald-500/25', title: 'الفواتير والمدفوعات', desc: 'أصدر فواتير إلكترونية متوافقة ضريبياً وتابع المستحقات بدقة.' },
  { icon: Dumbbell,    color: 'from-orange-500 to-red-500',       shadow: 'shadow-orange-500/25', title: 'جلسات التدريب', desc: 'ربط المدربين بأعضائهم وجدولة الجلسات مع إشعارات تلقائية.' },
  { icon: BarChart3,   color: 'from-pink-500 to-rose-600',        shadow: 'shadow-pink-500/25',   title: 'تقارير ذكية', desc: 'لوحة تحليلية شاملة للإيرادات والحضور ومعدل الاحتفاظ بالأعضاء.' },
  { icon: Bell,        color: 'from-yellow-500 to-amber-600',     shadow: 'shadow-yellow-500/25', title: 'الإعلانات الفورية', desc: 'أرسل إعلانات فورية للموظفين أو الأعضاء مع تحكم كامل في الجمهور.' },
  { icon: ShieldCheck, color: 'from-indigo-500 to-blue-600',      shadow: 'shadow-indigo-500/25', title: 'أمان متعدد الأدوار', desc: 'صلاحيات مخصصة لكل دور: مدير، موظف، كاشير، مدرب، وعضو.' },
  { icon: Smartphone,  color: 'from-violet-500 to-pink-600',      shadow: 'shadow-violet-500/25', title: 'بوابة الأعضاء', desc: 'تطبيق ويب للأعضاء لمتابعة اشتراكاتهم وجلساتهم وفواتيرهم.' },
];

const STATS = [
  { number: '٢٤+',   label: 'نادي يستخدم المنصة' },
  { number: '٣٨٠٠+', label: 'عضو مُدار' },
  { number: '٩٩.٩٪', label: 'وقت التشغيل' },
  { number: '٤.٩',   label: 'تقييم المستخدمين' },
];

const STEPS = [
  { num: '01', icon: Building2, title: 'سجّل ناديك',            desc: 'أنشئ حسابك في دقيقتين وخصّص هوية ناديك بالألوان والشعار.' },
  { num: '02', icon: Users,     title: 'أضف الفريق والأعضاء',    desc: 'استورد قائمة أعضائك أو أضفهم يدوياً مع تحديد الباقات.' },
  { num: '03', icon: Zap,       title: 'ابدأ الإدارة الذكية',    desc: 'راقب كل شيء من لوحة تحكم واحدة بالوقت الحقيقي.' },
];

// Testimonials come from platform content store (dynamic)

// ── Main Component ─────────────────────────────────────────────────────────────

export default function LandingPage() {
  const { content } = usePlatformContent();
  const h = content.hero;

  // Map store plans to landing page shape
  const PLANS = content.plans.map(p => ({
    name: p.name, price: p.price, desc: p.desc,
    gradient: p.highlighted,
    color: p.highlighted ? 'border-violet-500/50' : 'border-[color:var(--lp-border)]',
    badge: p.badge || null,
    features: p.features,
  }));

  return (
    <div className="min-h-screen bg-[var(--lp-bg)] text-[color:var(--lp-txt)] overflow-x-hidden" dir="rtl">
      <MarketingHeader />

      {/* ══ HERO ══════════════════════════════════════════════════════════════════ */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
        {/* Background layers */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 opacity-[0.8]"
            style={{ backgroundImage: 'linear-gradient(var(--lp-grid-color) 1px,transparent 1px),linear-gradient(to right,var(--lp-grid-color) 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
          <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.25, 0.15] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-1/4 right-1/3 w-[600px] h-[600px] rounded-full bg-violet-600/20 blur-[120px]" />
          <motion.div animate={{ scale: [1.2, 1, 1.2], opacity: [0.1, 0.2, 0.1] }} transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
            className="absolute bottom-1/4 left-1/3 w-[500px] h-[500px] rounded-full bg-cyan-600/15 blur-[100px]" />
          <motion.div animate={{ scale: [1, 1.15, 1], opacity: [0.08, 0.15, 0.08] }} transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-indigo-700/10 blur-[140px]" />
        </div>

        {/* Floating particles */}
        {[...Array(6)].map((_, i) => (
          <motion.div key={i} className="absolute rounded-full"
            style={{ width: `${6 + i * 4}px`, height: `${6 + i * 4}px`, background: i % 2 === 0 ? 'rgba(139,92,246,0.4)' : 'rgba(6,182,212,0.3)', top: `${15 + i * 12}%`, left: i % 2 === 0 ? `${10 + i * 8}%` : `${70 + i * 4}%` }}
            animate={{ y: [0, -20, 0], opacity: [0.3, 0.8, 0.3] }}
            transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut', delay: i * 0.5 }} />
        ))}

        <div className="relative mx-auto max-w-5xl px-6 text-center">

          {/* Top badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-sm text-violet-300 mb-10"
          >
            <Sparkles size={14} className="text-violet-400" />
            منصة إدارة الأندية الرياضية الأذكى في السعودية
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-pulse" />
          </motion.div>

          {/* Tagline above brand */}
          <motion.p
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15 }}
            className="text-[color:var(--lp-txt40)] text-base sm:text-lg tracking-[0.25em] uppercase mb-3 font-medium"
          >
            {h.tagline}
          </motion.p>

          {/* SUBRIVE — main brand hero */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative mb-6"
          >
            {/* Glow halo */}
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-24 blur-[80px] bg-gradient-to-r from-violet-600/40 via-indigo-500/30 to-cyan-600/30 pointer-events-none" />
            <h1 className="relative text-[72px] sm:text-[100px] lg:text-[130px] font-black leading-none tracking-tight select-none"
              style={{ background: 'var(--lp-brand-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {h.brandName}
            </h1>
          </motion.div>

          {/* Divider */}
          <motion.div
            initial={{ opacity: 0, scaleX: 0 }} animate={{ opacity: 1, scaleX: 1 }}
            transition={{ duration: 0.7, delay: 0.5 }}
            className="flex items-center justify-center gap-4 mb-7"
          >
            <div className="h-px w-20 bg-gradient-to-l from-violet-500/60 to-transparent" />
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-violet-500/20 bg-violet-500/5">
              <Zap size={12} className="text-violet-400" fill="currentColor" />
              <span className="text-violet-300 text-xs font-semibold tracking-widest">SaaS Platform</span>
            </div>
            <div className="h-px w-20 bg-gradient-to-r from-violet-500/60 to-transparent" />
          </motion.div>

          {/* Description */}
          <motion.p
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.6 }}
            className="text-base sm:text-lg text-[color:var(--lp-txt50)] max-w-lg mx-auto mb-10 leading-relaxed"
          >
            {h.description}
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.75 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-3"
          >
            <motion.button
              whileHover={{ scale: 1.05, boxShadow: '0 0 50px rgba(139,92,246,0.55)' }}
              whileTap={{ scale: 0.97 }}
              onClick={() => document.querySelector('#contact')?.scrollIntoView({ behavior: 'smooth' })}
              className="flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold text-base shadow-2xl shadow-violet-500/30"
            >
              <Zap size={18} fill="white" />
              {h.ctaPrimary}
            </motion.button>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
              <Link href="/login"
                className="flex items-center gap-2 px-8 py-4 rounded-2xl border border-[color:var(--lp-border-m)] bg-[var(--lp-surface)] text-[color:var(--lp-txt80)] font-medium text-base hover:bg-[var(--lp-surface-h)] hover:text-[color:var(--lp-txt)] transition-all"
              >
                {h.ctaSecondary}
                <ArrowLeft size={16} className="rotate-180 text-violet-400" />
              </Link>
            </motion.div>
          </motion.div>

          {/* Social proof */}
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}
            className="mt-10 flex flex-wrap items-center justify-center gap-5"
          >
            <div className="flex items-center gap-1.5">
              {[...Array(5)].map((_, i) => <Star key={i} size={13} fill="#fbbf24" className="text-yellow-400" />)}
              <span className="text-[color:var(--lp-txt40)] text-sm mr-1">{h.proofRating}</span>
            </div>
            <span className="text-[color:var(--lp-txt15)]">|</span>
            <span className="text-[color:var(--lp-txt40)] text-sm flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-emerald-400" /> بدون بطاقة ائتمانية
            </span>
            <span className="text-[color:var(--lp-txt15)]">|</span>
            <span className="text-[color:var(--lp-txt40)] text-sm flex items-center gap-1.5">
              <Clock size={13} className="text-cyan-400" /> تفعيل فوري
            </span>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div className="absolute bottom-8 left-1/2 -translate-x-1/2" animate={{ y: [0, 8, 0] }} transition={{ duration: 2, repeat: Infinity }}>
          <div className="w-6 h-10 rounded-full border-2 border-[color:var(--lp-border-l)] flex items-start justify-center pt-2">
            <motion.div className="w-1.5 h-2.5 rounded-full bg-[color:var(--lp-txt40)]" animate={{ opacity: [1, 0, 1], y: [0, 6, 0] }} transition={{ duration: 2, repeat: Infinity }} />
          </div>
        </motion.div>
      </section>

      {/* ══ STATS ════════════════════════════════════════════════════════════════ */}
      <section className="relative py-16 border-y border-[color:var(--lp-border)] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-violet-900/10 via-transparent to-cyan-900/10" />
        <div className="mx-auto max-w-5xl px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {content.stats.map((s, i) => (
              <FadeUp key={i} delay={i * 0.1} className="text-center">
                <motion.p className="text-4xl font-black bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent"
                  initial={{ scale: 0.5, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: i * 0.1, type: 'spring' }}>
                  {s.number}
                </motion.p>
                <p className="text-[color:var(--lp-txt50)] text-sm mt-1">{s.label}</p>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ══ PARTNERS ════════════════════════════════════════════════════════════ */}
      <PartnersStrip partners={content.partners} />

      {/* ══ FEATURES ═════════════════════════════════════════════════════════════ */}
      <section id="features" className="py-24 px-6">
        <div className="mx-auto max-w-6xl">
          <FadeUp className="text-center mb-16">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-1.5 text-sm text-cyan-300 mb-4">
              <TrendingUp size={14} /> كل ما تحتاجه
            </div>
            <h2 className="text-4xl sm:text-5xl font-black mb-4">
              منصة متكاملة لكل
              <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent"> جانب من ناديك</span>
            </h2>
            <p className="text-[color:var(--lp-txt50)] text-lg max-w-xl mx-auto">من لحظة دخول العضو حتى استلام الفاتورة — كل شيء آلي ومتزامن.</p>
          </FadeUp>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {content.features.map((f, i) => {
              const FIcon = resolveIcon(f.icon);
              return (
              <FadeUp key={i} delay={i * 0.07}>
                <motion.div whileHover={{ y: -6, scale: 1.02 }} transition={{ type: 'spring', stiffness: 300 }}
                  className="group relative rounded-2xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] p-5 hover:border-[color:var(--lp-border-l)] hover:bg-[var(--lp-surface-h)] transition-all cursor-default overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-transparent to-white/[0.02] opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-4 shadow-lg ${f.shadow ?? ''}`}>
                    <FIcon size={20} className="text-white" />
                  </div>
                  <h3 className="font-bold text-sm text-[color:var(--lp-txt)] mb-1.5">{f.title}</h3>
                  <p className="text-xs text-[color:var(--lp-txt40)] leading-relaxed">{f.desc}</p>
                </motion.div>
              </FadeUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* ══ HOW IT WORKS ═════════════════════════════════════════════════════════ */}
      <section id="how" className="py-24 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-violet-900/10 to-transparent" />
        <div className="mx-auto max-w-5xl relative">
          <FadeUp className="text-center mb-16">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-sm text-violet-300 mb-4">
              <Zap size={14} /> بسيط وسريع
            </div>
            <h2 className="text-4xl sm:text-5xl font-black mb-4">
              ابدأ في <span className="bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">٣ خطوات</span>
            </h2>
            <p className="text-[color:var(--lp-txt50)] text-lg">لا تعقيد، لا تدريب طويل — فقط سجّل وابدأ.</p>
          </FadeUp>

          <div className="relative">
            <div className="hidden md:block absolute top-12 right-[16.6%] left-[16.6%] h-0.5 bg-gradient-to-l from-violet-500/20 via-violet-500/60 to-violet-500/20" />
            <div className="grid md:grid-cols-3 gap-8">
              {STEPS.map((step, i) => (
                <FadeUp key={i} delay={i * 0.2}>
                  <div className="relative text-center">
                    <motion.div whileHover={{ scale: 1.08, rotate: 3 }} className="relative mx-auto h-24 w-24 mb-6">
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-violet-600/30 to-indigo-600/30 blur-xl" />
                      <div className="relative h-full w-full rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-600/20 to-indigo-600/20 flex flex-col items-center justify-center gap-1">
                        <span className="text-xs font-black text-violet-400 tracking-widest">{step.num}</span>
                        <step.icon size={24} className="text-white" />
                      </div>
                    </motion.div>
                    <h3 className="text-lg font-bold text-[color:var(--lp-txt)] mb-2">{step.title}</h3>
                    <p className="text-[color:var(--lp-txt40)] text-sm leading-relaxed">{step.desc}</p>
                  </div>
                </FadeUp>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══ PRICING ══════════════════════════════════════════════════════════════ */}
      <section id="pricing" className="py-24 px-6">
        <div className="mx-auto max-w-5xl">
          <FadeUp className="text-center mb-16">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-sm text-emerald-300 mb-4">
              <HeartHandshake size={14} /> شفافية كاملة
            </div>
            <h2 className="text-4xl sm:text-5xl font-black mb-4">
              باقات <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">تناسب كل نادٍ</span>
            </h2>
            <p className="text-[color:var(--lp-txt50)] text-lg">لا رسوم مخفية، لا التزامات — يمكن الترقية أو الإلغاء في أي وقت.</p>
          </FadeUp>

          <div className="grid md:grid-cols-3 gap-6">
            {PLANS.map((plan, i) => (
              <FadeUp key={i} delay={i * 0.15}>
                <motion.div whileHover={{ y: -8, scale: 1.02 }} transition={{ type: 'spring', stiffness: 300 }}
                  className={`relative rounded-3xl border ${plan.color} overflow-hidden ${plan.gradient ? 'bg-gradient-to-b from-violet-900/40 to-indigo-900/30' : 'bg-[var(--lp-surface)]'} p-7 h-full flex flex-col`}>
                  {plan.gradient && <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-transparent" />}
                  {plan.badge && (
                    <div className="absolute top-4 left-4 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-1 text-xs font-bold text-white shadow-lg shadow-violet-500/30">
                      {plan.badge}
                    </div>
                  )}
                  <div className="relative flex flex-col flex-1">
                    <h3 className="text-lg font-bold text-[color:var(--lp-txt)] mb-1">{plan.name}</h3>
                    <p className="text-[color:var(--lp-txt40)] text-sm mb-5">{plan.desc}</p>
                    <div className="flex items-end gap-1 mb-6">
                      <span className="text-4xl font-black text-[color:var(--lp-txt)]">{plan.price}</span>
                      <span className="text-[color:var(--lp-txt40)] mb-1.5 text-sm">ر.س / شهر</span>
                    </div>
                    <ul className="space-y-3 flex-1 mb-7">
                      {plan.features.map((f, j) => (
                        <motion.li key={j} initial={{ opacity: 0, x: 10 }} whileInView={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.3 + j * 0.07 }} viewport={{ once: true }}
                          className="flex items-center gap-2.5 text-sm text-[color:var(--lp-txt70)]">
                          <CheckCircle2 size={15} className={plan.gradient ? 'text-violet-400' : 'text-[color:var(--lp-txt40)]'} />
                          {f}
                        </motion.li>
                      ))}
                    </ul>
                    <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                      onClick={() => document.querySelector('#contact')?.scrollIntoView({ behavior: 'smooth' })}
                      className={`w-full py-3 rounded-xl font-semibold text-sm transition-all ${plan.gradient ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/30 hover:shadow-violet-500/50' : 'border border-[color:var(--lp-border-m)] bg-[var(--lp-surface)] text-[color:var(--lp-txt)] hover:bg-[var(--lp-surface-h)]'}`}>
                      ابدأ الآن
                    </motion.button>
                  </div>
                </motion.div>
              </FadeUp>
            ))}
          </div>

          <FadeIn delay={0.3} className="mt-8 text-center">
            <p className="text-[color:var(--lp-txt30)] text-sm flex items-center justify-center gap-2">
              <Lock size={13} className="text-emerald-400" />
              جميع الباقات تشمل تجربة مجانية ١٤ يوماً بدون بطاقة ائتمانية
            </p>
          </FadeIn>
        </div>
      </section>

      {/* ══ TESTIMONIALS ═════════════════════════════════════════════════════════ */}
      <section className="py-24 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-violet-900/8 to-transparent" />
        <div className="mx-auto max-w-5xl relative">
          <FadeUp className="text-center mb-14">
            <div className="inline-flex items-center gap-2 rounded-full border border-yellow-500/30 bg-yellow-500/10 px-4 py-1.5 text-sm text-yellow-300 mb-4">
              <Star size={14} fill="currentColor" /> آراء عملائنا
            </div>
            <h2 className="text-4xl font-black">ماذا يقول أصحاب الأندية؟</h2>
          </FadeUp>

          <div className="grid md:grid-cols-3 gap-6">
            {content.testimonials.filter(t => t.enabled !== false).map((t, i) => (
              <FadeUp key={i} delay={i * 0.15}>
                <motion.div whileHover={{ y: -4 }}
                  className="rounded-2xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] p-6 space-y-4 hover:border-[color:var(--lp-border-m)] transition-colors">
                  <div className="flex items-center gap-1">
                    {[...Array(t.stars)].map((_, j) => <Star key={j} size={13} fill="#fbbf24" className="text-yellow-400" />)}
                  </div>
                  <p className="text-[color:var(--lp-txt60)] text-sm leading-relaxed">"{t.quote}"</p>
                  <div className="flex items-center gap-3 pt-2 border-t border-[color:var(--lp-border)]">
                    <div className="h-9 w-9 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-sm text-white">
                      {t.avatar}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[color:var(--lp-txt)]">{t.name}</p>
                      <p className="text-xs text-[color:var(--lp-txt40)]">{t.role}</p>
                    </div>
                  </div>
                </motion.div>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ══ WHY US ═══════════════════════════════════════════════════════════════ */}
      <section className="py-20 px-6">
        <div className="mx-auto max-w-5xl">
          <div className="rounded-3xl border border-[color:var(--lp-border)] bg-[var(--lp-surface-2)] overflow-hidden">
            <div className="grid md:grid-cols-2 gap-0">
              <SlideIn direction="right" className="p-10 lg:p-14 border-b md:border-b-0 md:border-l border-[color:var(--lp-border)]">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs text-indigo-300 mb-6">
                  <Globe size={13} /> مصنوع للسوق السعودي
                </div>
                <h2 className="text-3xl font-black text-[color:var(--lp-txt)] mb-4">لماذا SUBRIVE؟</h2>
                <ul className="space-y-4">
                  {[
                    { icon: '🇸🇦', text: 'مصمم للسوق السعودي — فواتير ضريبية متوافقة مع ZATCA' },
                    { icon: '⚡', text: 'إعداد سريع — ناديك يعمل خلال ساعة واحدة' },
                    { icon: '🔒', text: 'أمان بنكي — تشفير كامل وصلاحيات متدرجة' },
                    { icon: '📱', text: 'يعمل على كل الأجهزة — كمبيوتر، تابلت، جوال' },
                    { icon: '🔧', text: 'دعم فني بالعربية ٢٤/٧ عبر واتساب' },
                  ].map((item, i) => (
                    <motion.li key={i} initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }} viewport={{ once: true }}
                      className="flex items-start gap-3 text-sm text-[color:var(--lp-txt60)]">
                      <span className="text-base">{item.icon}</span>
                      {item.text}
                    </motion.li>
                  ))}
                </ul>
              </SlideIn>

              <SlideIn direction="left" delay={0.2} className="p-10 lg:p-14 flex flex-col justify-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-pink-500/30 bg-pink-500/10 px-3 py-1 text-xs text-pink-300 mb-6">
                  <TrendingUp size={13} /> أرقام حقيقية
                </div>
                <h3 className="text-2xl font-black text-[color:var(--lp-txt)] mb-6">الأندية التي تستخدم SUBRIVE</h3>
                <div className="space-y-5">
                  {[
                    { label: 'نسبة رضا المستخدمين',      value: 97, color: 'from-violet-500 to-purple-600' },
                    { label: 'توفير في وقت الإدارة',      value: 80, color: 'from-cyan-500 to-blue-600' },
                    { label: 'زيادة في تجديد الاشتراكات', value: 65, color: 'from-emerald-500 to-teal-600' },
                  ].map((bar, i) => (
                    <div key={i}>
                      <div className="flex justify-between mb-1.5 text-sm">
                        <span className="text-[color:var(--lp-txt60)]">{bar.label}</span>
                        <span className="text-[color:var(--lp-txt)] font-bold">{bar.value}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--lp-surface-h)] overflow-hidden">
                        <motion.div className={`h-full rounded-full bg-gradient-to-r ${bar.color}`}
                          initial={{ width: 0 }} whileInView={{ width: `${bar.value}%` }}
                          transition={{ duration: 1.2, delay: 0.3 + i * 0.2, ease: 'easeOut' }} viewport={{ once: true }} />
                      </div>
                    </div>
                  ))}
                </div>
              </SlideIn>
            </div>
          </div>
        </div>
      </section>

      {/* ══ CONTACT ══════════════════════════════════════════════════════════════ */}
      <section id="contact" className="py-24 px-6 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent dark:to-[#02040f] to-slate-100/80" />
          <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 8, repeat: Infinity }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-violet-700/10 blur-[100px]" />
        </div>

        <div className="relative mx-auto max-w-3xl">
          <FadeUp className="text-center mb-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-sm text-violet-300 mb-4">
              <MessageCircle size={14} /> تواصل معنا
            </div>
            <h2 className="text-4xl sm:text-5xl font-black mb-4">
              جاهز للبدء؟ <span className="bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">تواصل الآن</span>
            </h2>
            <p className="text-[color:var(--lp-txt50)] text-lg">اترك بياناتك وسيتواصل معك فريقنا خلال ٢٤ ساعة لتجهيز ناديك.</p>
          </FadeUp>

          <FadeUp delay={0.2}>
            <div className="rounded-3xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] p-8 lg:p-10 backdrop-blur-sm">
              <div className="grid sm:grid-cols-2 gap-4 mb-4">
                {[
                  { label: 'اسمك *',             placeholder: 'محمد العتيبي',    type: 'text'  },
                  { label: 'اسم النادي *',        placeholder: 'نادي الفجر',      type: 'text'  },
                  { label: 'رقم الجوال *',         placeholder: '+966 5X XXX XXXX', type: 'tel'  },
                ].map((field, i) => (
                  <div key={i} className="space-y-1.5">
                    <label className="text-xs font-medium text-[color:var(--lp-txt50)]">{field.label}</label>
                    <input type={field.type} placeholder={field.placeholder}
                      className="w-full rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] px-4 py-3 text-sm text-[color:var(--lp-txt)] placeholder:text-[color:var(--lp-txt25)] focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition-all" />
                  </div>
                ))}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[color:var(--lp-txt50)]">عدد الأعضاء التقريبي</label>
                  <select className="w-full rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-select)] px-4 py-3 text-sm text-[color:var(--lp-txt70)] focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition-all">
                    <option value="">اختر...</option>
                    <option>أقل من ١٠٠</option><option>١٠٠ – ٣٠٠</option><option>٣٠٠ – ٥٠٠</option><option>أكثر من ٥٠٠</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5 mb-6">
                <label className="text-xs font-medium text-[color:var(--lp-txt50)]">رسالتك</label>
                <textarea rows={3} placeholder="أخبرنا عن احتياجاتك..."
                  className="w-full rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] px-4 py-3 text-sm text-[color:var(--lp-txt)] placeholder:text-[color:var(--lp-txt25)] focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition-all resize-none" />
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <motion.button whileHover={{ scale: 1.03, boxShadow: '0 0 40px rgba(139,92,246,0.4)' }} whileTap={{ scale: 0.97 }}
                  className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold shadow-xl shadow-violet-500/30">
                  <Zap size={17} fill="white" /> أرسل الطلب
                </motion.button>
                <motion.a whileHover={{ scale: 1.03 }} href="https://wa.me/966500000000" target="_blank"
                  className="flex items-center justify-center gap-2 px-6 py-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 font-medium text-sm hover:bg-emerald-500/20 transition-colors">
                  <Phone size={16} /> واتساب مباشر
                </motion.a>
              </div>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* ══ FINAL CTA ════════════════════════════════════════════════════════════ */}
      <section className="py-20 px-6">
        <FadeUp>
          <div className="mx-auto max-w-3xl rounded-3xl overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-800/60 via-indigo-900/80 to-violet-900/60" />
            <div className="absolute inset-0 opacity-30"
              style={{ backgroundImage: 'radial-gradient(circle at 20% 80%,rgba(139,92,246,0.4) 0%,transparent 50%),radial-gradient(circle at 80% 20%,rgba(6,182,212,0.3) 0%,transparent 50%)' }} />
            <div className="relative text-center px-8 py-14">
              <motion.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 4, repeat: Infinity }} className="text-5xl mb-4">🚀</motion.div>
              <h2 className="text-3xl sm:text-4xl font-black text-white mb-3">ناديك يستحق الأفضل</h2>
              <p className="text-white/60 text-base mb-8">انضم لـ ٢٤+ نادٍ يُدير عملياته بذكاء مع SUBRIVE</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
                  onClick={() => document.querySelector('#contact')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-8 py-4 rounded-xl bg-white text-violet-900 font-bold text-sm shadow-2xl hover:bg-white/90 transition-colors">
                  ابدأ تجربتك المجانية — ١٤ يوم
                </motion.button>
                <Link href="/login" className="flex items-center gap-2 text-white/70 hover:text-white text-sm transition-colors">
                  شاهد العرض التجريبي <ChevronRight size={16} className="rotate-180" />
                </Link>
              </div>
            </div>
          </div>
        </FadeUp>
      </section>

      {/* ── Announcements ── */}
      <AnnouncementsCarousel items={content.announcements} />

      {/* ── News ── */}
      <NewsSection items={content.news} />

      <MarketingFooter />
    </div>
  );
}
