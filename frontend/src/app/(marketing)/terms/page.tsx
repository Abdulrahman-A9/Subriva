'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Scale, AlertCircle, CheckCircle2, XCircle, CreditCard, ShieldCheck } from 'lucide-react';
import { MarketingHeader } from '@/components/marketing/header';
import { MarketingFooter } from '@/components/marketing/footer';

function FadeUp({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay }}
      className={className}>
      {children}
    </motion.div>
  );
}

const SECTIONS = [
  {
    icon: CheckCircle2,
    color: 'from-emerald-500 to-teal-600',
    title: 'قبول الشروط',
    content: [
      'باستخدامك لمنصة SUBRIVE فأنت تقرّ بموافقتك الكاملة على هذه الشروط.',
      'إذا كنت تمثل جهة تجارية فأنت تقرّ بأنك مخوّل لقبول هذه الشروط.',
      'نحتفظ بالحق في تعديل هذه الشروط مع إشعارك مسبقاً عبر البريد الإلكتروني.',
      'استمرارك في الاستخدام بعد التعديل يُعدّ قبولاً للشروط المعدّلة.',
    ],
  },
  {
    icon: ShieldCheck,
    color: 'from-violet-500 to-indigo-600',
    title: 'الخدمة المقدمة',
    content: [
      'نوفر منصة SaaS لإدارة الأندية الرياضية (Members، Billing، Attendance، الخ).',
      'نلتزم بتوفير الخدمة بنسبة uptime 99.5٪ شهرياً.',
      'قد نوقف الخدمة مؤقتاً للصيانة مع إشعار مسبق قدر المستطاع.',
      'نحتفظ بالحق في تطوير وتحديث الخدمة دون إشعار مسبق.',
    ],
  },
  {
    icon: CreditCard,
    color: 'from-blue-500 to-cyan-600',
    title: 'الاشتراك والفوترة',
    content: [
      'تُحتسب الرسوم شهرياً أو سنوياً حسب الخطة المختارة.',
      'الدفع مقدماً — لا تُستردّ الرسوم إلا في حالات محددة (انتهاك من جانبنا).',
      'التجربة المجانية ١٤ يوماً، وبعدها يُطلب إدخال وسيلة دفع.',
      'تمنح ٩٠٪ من رسوم الاشتراك كرصيد عند الترقية خلال الدورة الحالية.',
      'عند انتهاء صلاحية الدفع نُرسل ٣ تنبيهات قبل إيقاف الخدمة.',
    ],
  },
  {
    icon: AlertCircle,
    color: 'from-amber-500 to-orange-600',
    title: 'الاستخدام المقبول',
    content: [
      'يُمنع استخدام المنصة لأي غرض غير مشروع أو مخالف للأنظمة السعودية.',
      'يُمنع محاولة اختراق أو تعطيل أو استغلال ثغرات في المنصة.',
      'يُمنع مشاركة بيانات الدخول مع أشخاص غير مصرح لهم.',
      'أنت مسؤول عن محتوى البيانات التي تدخلها في المنصة.',
      'يحق لنا إيقاف الحساب فوراً عند انتهاك هذه البنود مع استرداد البيانات.',
    ],
  },
  {
    icon: XCircle,
    color: 'from-rose-500 to-red-600',
    title: 'حدود المسؤولية',
    content: [
      'SUBRIVE غير مسؤولة عن الأضرار غير المباشرة الناتجة عن استخدام المنصة.',
      'الحد الأقصى لمسؤوليتنا هو مبلغ الاشتراك المدفوع خلال آخر ٣ أشهر.',
      'لا نضمن توافق المنصة مع أنظمة طرف ثالث لم نعلن عنها رسمياً.',
      'نوصي دائماً بعمل نسخ احتياطية من البيانات المهمة على أجهزتك.',
    ],
  },
  {
    icon: Scale,
    color: 'from-cyan-500 to-teal-600',
    title: 'القانون المنظّم',
    content: [
      'تخضع هذه الشروط لقوانين المملكة العربية السعودية.',
      'أي نزاعات تُحسم أمام المحاكم السعودية المختصة.',
      'نلتزم بأنظمة التجارة الإلكترونية وحماية البيانات الشخصية السعودية (PDPL).',
      'نلتزم بمتطلبات هيئة الزكاة والضريبة والجمارك (ZATCA) للفواتير الإلكترونية.',
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--lp-bg)] text-[color:var(--lp-txt)]" dir="rtl">
      <MarketingHeader />

      {/* Hero */}
      <section className="pt-28 pb-12 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-gradient-to-b from-blue-700/10 to-transparent blur-3xl" />
        </div>
        <FadeUp className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-sm text-blue-300 mb-5">
            <Scale size={14} /> الشروط والأحكام
          </div>
          <h1 className="text-4xl sm:text-5xl font-black mb-4">شروط الاستخدام</h1>
          <p className="text-[color:var(--lp-txt50)] max-w-xl mx-auto">
            يُرجى قراءة هذه الشروط بعناية قبل استخدام منصة SUBRIVE.
          </p>
          <p className="text-xs text-[color:var(--lp-txt30)] mt-4">آخر تحديث: مارس ٢٠٢٦ — النسخة ٢.١</p>
        </FadeUp>
      </section>

      {/* Quick summary */}
      <section className="pb-12 px-6">
        <div className="mx-auto max-w-4xl">
          <FadeUp>
            <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-6">
              <p className="text-sm font-bold text-[color:var(--lp-txt)] mb-3">📋 ملخص سريع (غير رسمي)</p>
              <ul className="space-y-2 text-sm text-[color:var(--lp-txt60)]">
                <li className="flex gap-2"><CheckCircle2 size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" /> استخدم المنصة للإدارة المشروعة لناديك فقط</li>
                <li className="flex gap-2"><CheckCircle2 size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" /> الدفع مقدماً، والرسوم غير مستردة إلا وفق الاستثناءات</li>
                <li className="flex gap-2"><CheckCircle2 size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" /> بياناتك ملكك ويمكنك تصديرها في أي وقت</li>
                <li className="flex gap-2"><CheckCircle2 size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" /> النزاعات تُحل وفق القانون السعودي</li>
              </ul>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* Sections */}
      <section className="pb-24 px-6">
        <div className="mx-auto max-w-4xl space-y-6">
          {SECTIONS.map((sec, i) => (
            <FadeUp key={i} delay={i * 0.07}>
              <div className="rounded-2xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] overflow-hidden">
                <div className="flex items-center gap-3 p-6 pb-4 border-b border-[color:var(--lp-border)]">
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${sec.color} flex items-center justify-center flex-shrink-0`}>
                    <sec.icon size={17} className="text-white" />
                  </div>
                  <h2 className="font-bold text-lg text-[color:var(--lp-txt)]">{sec.title}</h2>
                </div>
                <ul className="p-6 space-y-3">
                  {sec.content.map((line, j) => (
                    <li key={j} className="flex gap-2.5 text-sm text-[color:var(--lp-txt60)] leading-relaxed">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-violet-500/60 flex-shrink-0" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            </FadeUp>
          ))}

          <FadeUp delay={0.4}>
            <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-6 text-center space-y-2">
              <p className="font-bold text-[color:var(--lp-txt)]">أسئلة حول الشروط؟</p>
              <p className="text-sm text-[color:var(--lp-txt50)]">
                راسلنا على{' '}
                <a href="mailto:legal@subrive.app" className="text-violet-400 hover:underline">legal@subrive.app</a>
              </p>
            </div>
          </FadeUp>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
