'use client';

import { useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import Link from 'next/link';
import {
  CheckCircle2, X, Zap, HeartHandshake, Lock, Star,
  ChevronDown, Users, ScanLine, Receipt, BarChart3,
  ShieldCheck, Smartphone, Bell, Dumbbell, MessageCircle,
  Building2, Phone, Globe, Crown,
} from 'lucide-react';
import { MarketingHeader } from '@/components/marketing/header';
import { MarketingFooter } from '@/components/marketing/footer';
import { usePlatformContent } from '@/stores/platform-content.store';

/* ─── Animation helpers ─────────────────────────────────────────────────────── */
function FadeUp({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={className}>
      {children}
    </motion.div>
  );
}

/* ─── Data ──────────────────────────────────────────────────────────────────── */
const COMPARE_FEATURES = [
  { label: 'عدد الأعضاء',          basic: 'حتى ١٠٠',    pro: 'حتى ٥٠٠',    enterprise: 'غير محدود' },
  { label: 'عدد الموظفين',         basic: '٣',           pro: '١٠',          enterprise: 'غير محدود' },
  { label: 'إدارة الأعضاء',        basic: true,          pro: true,          enterprise: true },
  { label: 'تسجيل الحضور QR',      basic: true,          pro: true,          enterprise: true },
  { label: 'الفواتير والمدفوعات',   basic: true,          pro: true,          enterprise: true },
  { label: 'تقارير أساسية',         basic: true,          pro: true,          enterprise: true },
  { label: 'بوابة الأعضاء',        basic: false,         pro: true,          enterprise: true },
  { label: 'جدولة جلسات التدريب',  basic: false,         pro: true,          enterprise: true },
  { label: 'إشعارات واتساب',       basic: false,         pro: true,          enterprise: true },
  { label: 'تقارير متقدمة وذكية',  basic: false,         pro: true,          enterprise: true },
  { label: 'فواتير ZATCA',         basic: false,         pro: true,          enterprise: true },
  { label: 'تعدد الفروع',          basic: false,         pro: false,         enterprise: true },
  { label: 'API مخصصة',            basic: false,         pro: false,         enterprise: true },
  { label: 'تخصيص كامل للواجهة',   basic: false,         pro: false,         enterprise: true },
  { label: 'مدير حساب مخصص',       basic: false,         pro: false,         enterprise: true },
  { label: 'الدعم الفني',           basic: 'بريد إلكتروني', pro: 'واتساب + بريد', enterprise: '٢٤/٧ مخصص' },
];

const FAQS = [
  { q: 'هل هناك تجربة مجانية؟', a: 'نعم، جميع الباقات تشمل تجربة مجانية لمدة ١٤ يوماً بدون الحاجة لبطاقة ائتمانية. يمكنك الترقية أو الإلغاء في أي وقت خلال فترة التجربة.' },
  { q: 'هل يمكنني تغيير الباقة لاحقاً؟', a: 'بالتأكيد. يمكنك الترقية أو التخفيض في أي وقت. عند الترقية يتم احتساب الفارق بشكل تناسبي، وعند التخفيض تستمر الباقة الحالية حتى نهاية دورة الفوترة.' },
  { q: 'ما طرق الدفع المقبولة؟', a: 'نقبل بطاقات مدى، وفيزا، وماستركارد. كما نوفر إمكانية الدفع السنوي مع خصم ١٥٪. يمكن أيضاً الدفع بالتحويل البنكي للعقود السنوية.' },
  { q: 'هل البيانات محمية؟', a: 'أمان بياناتك أولويتنا. نستخدم تشفير TLS 256-bit، وتنسيخ يومي للبيانات، وخوادم موجودة في السعودية متوافقة مع أنظمة حماية البيانات المحلية.' },
  { q: 'ماذا يحدث عند إلغاء الاشتراك؟', a: 'عند الإلغاء، تستمر الخدمة حتى نهاية فترة الفوترة. بعدها يمكنك تصدير جميع بياناتك بصيغة Excel أو CSV خلال ٣٠ يوماً.' },
  { q: 'هل يدعم النظام تعدد الفروع؟', a: 'نعم، باقة المؤسسة تدعم إضافة فروع متعددة تحت حساب واحد مع لوحة تحكم موحدة وتقارير مجمعة لجميع الفروع.' },
];

/* ─── FAQ Item ──────────────────────────────────────────────────────────────── */
function FAQItem({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <FadeUp delay={index * 0.08}>
      <div className="border border-[color:var(--lp-border)] rounded-2xl overflow-hidden">
        <button
          onClick={() => setOpen(o => !o)}
          className="w-full flex items-center justify-between px-6 py-5 text-right hover:bg-[var(--lp-surface)] transition-colors"
        >
          <span className="font-semibold text-[color:var(--lp-txt)] text-sm">{q}</span>
          <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronDown size={18} className="text-[color:var(--lp-txt40)] flex-shrink-0" />
          </motion.span>
        </button>
        <motion.div
          initial={false}
          animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          style={{ overflow: 'hidden' }}
        >
          <p className="px-6 pb-5 text-sm text-[color:var(--lp-txt50)] leading-relaxed border-t border-[color:var(--lp-border)]">
            {a}
          </p>
        </motion.div>
      </div>
    </FadeUp>
  );
}

/* ─── Cell helper ───────────────────────────────────────────────────────────── */
function Cell({ val, highlight }: { val: string | boolean; highlight?: boolean }) {
  if (val === true)  return <CheckCircle2 size={18} className={highlight ? 'text-violet-400 mx-auto' : 'text-emerald-400 mx-auto'} />;
  if (val === false) return <X size={16} className="text-[color:var(--lp-txt20)] mx-auto" />;
  return <span className={`text-sm ${highlight ? 'text-violet-300 font-semibold' : 'text-[color:var(--lp-txt60)]'}`}>{val}</span>;
}

/* ─── Main ──────────────────────────────────────────────────────────────────── */
export default function PricingPage() {
  const { content } = usePlatformContent();
  const [annual, setAnnual] = useState(false);

  const PLANS = content.plans.map(p => ({
    ...p,
    gradient: p.highlighted,
    color: p.highlighted ? 'border-violet-500/60' : 'border-[color:var(--lp-border)]',
  }));

  return (
    <div className="min-h-screen bg-[var(--lp-bg)] text-[color:var(--lp-txt)]" dir="rtl">
      <MarketingHeader />

      {/* ── Hero ── */}
      <section className="pt-28 pb-16 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-b from-violet-700/15 to-transparent blur-3xl" />
        </div>
        <FadeUp className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-sm text-emerald-300 mb-5">
            <HeartHandshake size={14} /> شفافية كاملة بلا رسوم مخفية
          </div>
          <h1 className="text-5xl sm:text-6xl font-black mb-4 leading-tight">
            باقات <span className="bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">تناسب كل نادٍ</span>
          </h1>
          <p className="text-[color:var(--lp-txt50)] text-xl max-w-2xl mx-auto">
            ابدأ مجاناً لمدة ١٤ يوماً. لا بطاقة ائتمانية. لا التزامات.
          </p>
        </FadeUp>

        {/* Annual toggle */}
        <FadeUp delay={0.15} className="mt-8 flex items-center justify-center gap-3">
          <span className={`text-sm font-medium ${!annual ? 'text-[color:var(--lp-txt)]' : 'text-[color:var(--lp-txt40)]'}`}>شهري</span>
          <button
            onClick={() => setAnnual(a => !a)}
            className={`relative w-12 h-6 rounded-full transition-colors ${annual ? 'bg-violet-600' : 'bg-[var(--lp-border-l)]'}`}
          >
            <motion.div
              animate={{ x: annual ? 24 : 2 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className="absolute top-1 w-4 h-4 bg-white rounded-full shadow"
            />
          </button>
          <span className={`text-sm font-medium flex items-center gap-1.5 ${annual ? 'text-[color:var(--lp-txt)]' : 'text-[color:var(--lp-txt40)]'}`}>
            سنوي
            <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-full border border-emerald-500/30">وفّر ١٥٪</span>
          </span>
        </FadeUp>
      </section>

      {/* ── Plans ── */}
      <section className="pb-20 px-6">
        <div className="mx-auto max-w-5xl">
          <div className="grid md:grid-cols-3 gap-6">
            {PLANS.map((plan, i) => {
              const price = annual
                ? String(Math.round(parseInt(plan.price.replace(/[^\d]/g, '')) * 0.85)) + ' ر.س'
                : plan.price + ' ر.س';
              return (
                <FadeUp key={i} delay={i * 0.15}>
                  <motion.div
                    whileHover={{ y: -10, scale: 1.02 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className={`relative rounded-3xl border ${plan.color} overflow-hidden h-full flex flex-col
                      ${plan.gradient ? 'bg-gradient-to-b from-violet-900/40 to-indigo-900/30' : 'bg-[var(--lp-surface)]'}`}
                  >
                    {plan.gradient && <div className="absolute inset-0 bg-gradient-to-br from-violet-500/8 to-transparent pointer-events-none" />}
                    {plan.badge && (
                      <div className="absolute top-5 left-5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-1 text-xs font-bold text-white shadow-lg shadow-violet-500/30 flex items-center gap-1">
                        <Crown size={11} /> {plan.badge}
                      </div>
                    )}
                    <div className="relative p-8 flex flex-col flex-1">
                      <h3 className="text-xl font-bold text-[color:var(--lp-txt)] mb-1">{plan.name}</h3>
                      <p className="text-[color:var(--lp-txt40)] text-sm mb-6">{plan.desc}</p>
                      <div className="flex items-end gap-1 mb-2">
                        <span className="text-5xl font-black text-[color:var(--lp-txt)]">{plan.price}</span>
                        <span className="text-[color:var(--lp-txt40)] mb-2 text-sm">ر.س / شهر</span>
                      </div>
                      {annual && (
                        <p className="text-xs text-emerald-400 mb-6">= {price} مع الدفع السنوي</p>
                      )}
                      {!annual && <div className="mb-6" />}
                      <ul className="space-y-3 flex-1 mb-8">
                        {plan.features.map((f, j) => (
                          <motion.li key={j}
                            initial={{ opacity: 0, x: 10 }} whileInView={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.2 + j * 0.07 }} viewport={{ once: true }}
                            className="flex items-center gap-2.5 text-sm text-[color:var(--lp-txt70)]">
                            <CheckCircle2 size={15} className={plan.gradient ? 'text-violet-400 flex-shrink-0' : 'text-[color:var(--lp-txt40)] flex-shrink-0'} />
                            {f}
                          </motion.li>
                        ))}
                      </ul>
                      <div className="space-y-3">
                        <Link href="/register">
                          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                            className={`w-full py-3.5 rounded-xl font-bold text-sm text-center transition-all cursor-pointer
                              ${plan.gradient
                                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-xl shadow-violet-500/30 hover:shadow-violet-500/50'
                                : 'border border-[color:var(--lp-border-m)] bg-[var(--lp-surface)] text-[color:var(--lp-txt)] hover:bg-[var(--lp-surface-h)]'}`}>
                            ابدأ التجربة المجانية
                          </motion.div>
                        </Link>
                        <p className="text-[10px] text-center text-[color:var(--lp-txt25)]">لا بطاقة ائتمانية مطلوبة</p>
                      </div>
                    </div>
                  </motion.div>
                </FadeUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Comparison Table ── */}
      <section className="py-16 px-6">
        <div className="mx-auto max-w-5xl">
          <FadeUp className="text-center mb-12">
            <h2 className="text-3xl font-black mb-3">مقارنة تفصيلية بين الباقات</h2>
            <p className="text-[color:var(--lp-txt50)]">كل ما تحتاج معرفته قبل الاختيار</p>
          </FadeUp>

          <FadeUp delay={0.1}>
            <div className="rounded-3xl border border-[color:var(--lp-border)] overflow-hidden bg-[var(--lp-surface)]">
              {/* Header */}
              <div className="grid grid-cols-4 border-b border-[color:var(--lp-border)]">
                <div className="p-5" />
                {['أساسية', 'احترافية', 'مؤسسية'].map((name, i) => (
                  <div key={i} className={`p-5 text-center border-r border-[color:var(--lp-border)] first:border-r-0 ${i === 1 ? 'bg-violet-900/20' : ''}`}>
                    <p className="font-bold text-[color:var(--lp-txt)] text-sm">{name}</p>
                    {i === 1 && <span className="text-[10px] text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded-full">الأكثر شيوعاً</span>}
                  </div>
                ))}
              </div>

              {/* Rows */}
              {COMPARE_FEATURES.map((row, i) => (
                <div key={i} className={`grid grid-cols-4 border-b border-[color:var(--lp-border)] last:border-b-0 ${i % 2 === 0 ? '' : 'bg-[var(--lp-surface-2)]'}`}>
                  <div className="p-4 px-5 text-sm text-[color:var(--lp-txt60)] flex items-center">{row.label}</div>
                  <div className="p-4 flex items-center justify-center border-r border-[color:var(--lp-border)]"><Cell val={row.basic} /></div>
                  <div className="p-4 flex items-center justify-center border-r border-[color:var(--lp-border)] bg-violet-900/10"><Cell val={row.pro} highlight /></div>
                  <div className="p-4 flex items-center justify-center"><Cell val={row.enterprise} /></div>
                </div>
              ))}
            </div>
          </FadeUp>
        </div>
      </section>

      {/* ── Trusted by ── */}
      <section className="py-16 px-6">
        <div className="mx-auto max-w-5xl">
          <FadeUp className="rounded-3xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] p-10 text-center">
            <div className="flex flex-wrap justify-center gap-10">
              {[
                { icon: Lock,        text: 'بيانات مشفرة ١٠٠٪' },
                { icon: Globe,       text: 'خوادم في السعودية' },
                { icon: ShieldCheck, text: 'متوافق مع ZATCA' },
                { icon: Star,        text: 'تقييم ٤.٩ / ٥' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <item.icon size={18} className="text-violet-400" />
                  <span className="text-sm text-[color:var(--lp-txt60)] font-medium">{item.text}</span>
                </div>
              ))}
            </div>
          </FadeUp>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="py-16 px-6">
        <div className="mx-auto max-w-3xl">
          <FadeUp className="text-center mb-12">
            <h2 className="text-3xl font-black mb-3">أسئلة شائعة</h2>
            <p className="text-[color:var(--lp-txt50)]">كل ما يدور في ذهنك</p>
          </FadeUp>
          <div className="space-y-3">
            {FAQS.map((item, i) => <FAQItem key={i} {...item} index={i} />)}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 px-6">
        <FadeUp>
          <div className="mx-auto max-w-3xl rounded-3xl overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-800/60 via-indigo-900/80 to-violet-900/60" />
            <div className="absolute inset-0 opacity-20"
              style={{ backgroundImage: 'radial-gradient(circle at 20% 80%,rgba(139,92,246,0.5) 0%,transparent 50%),radial-gradient(circle at 80% 20%,rgba(6,182,212,0.4) 0%,transparent 50%)' }} />
            <div className="relative text-center px-8 py-14">
              <h2 className="text-3xl font-black text-white mb-3">غير مقتنع بعد؟</h2>
              <p className="text-white/60 mb-8">تحدث مع فريقنا وسنجيب على كل أسئلتك</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link href="/register">
                  <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
                    className="px-8 py-4 rounded-xl bg-white text-violet-900 font-bold text-sm shadow-2xl hover:bg-white/90 transition-colors cursor-pointer">
                    ابدأ ١٤ يوم مجاناً
                  </motion.div>
                </Link>
                <Link href="/contact"
                  className="flex items-center gap-2 px-6 py-4 rounded-xl border border-white/20 bg-white/10 text-white font-medium text-sm hover:bg-white/20 transition-colors">
                  <MessageCircle size={16} /> احجز عرضاً تجريبياً
                </Link>
              </div>
            </div>
          </div>
        </FadeUp>
      </section>

      <MarketingFooter />
    </div>
  );
}
