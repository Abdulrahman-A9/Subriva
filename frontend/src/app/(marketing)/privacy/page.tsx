'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Shield, Lock, Eye, Server, UserCheck, Mail } from 'lucide-react';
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
    icon: Eye,
    title: 'البيانات التي نجمعها',
    content: [
      'بيانات الحساب: الاسم والبريد الإلكتروني ورقم الجوال عند التسجيل.',
      'بيانات النادي: اسم النادي وعدد الأعضاء والمعلومات التشغيلية.',
      'بيانات الاستخدام: صفحات مُزارة، وقت التسجيل، الميزات المستخدمة.',
      'بيانات الفواتير: معلومات الدفع (مُشفّرة ولا نحتفظ ببيانات البطاقة).',
      'بيانات تقنية: عنوان IP، نوع المتصفح، نظام التشغيل.',
    ],
  },
  {
    icon: UserCheck,
    title: 'كيف نستخدم بياناتك',
    content: [
      'تشغيل الخدمة وتقديم الميزات المطلوبة.',
      'معالجة المدفوعات وإرسال الفواتير.',
      'التواصل معك بشأن خدمتك وإشعارات النظام.',
      'تحسين المنصة بناءً على أنماط الاستخدام المجمّعة.',
      'الامتثال للمتطلبات القانونية السعودية.',
    ],
  },
  {
    icon: Lock,
    title: 'كيف نحمي بياناتك',
    content: [
      'تشفير TLS 256-bit لجميع البيانات أثناء النقل.',
      'تشفير AES-256 للبيانات المخزّنة في قواعد البيانات.',
      'نسخ احتياطية يومية تلقائية على خوادم منفصلة.',
      'مراجعات أمنية دورية واختبارات اختراق.',
      'صلاحيات محدودة للوصول إلى البيانات حسب الدور.',
    ],
  },
  {
    icon: Server,
    title: 'تخزين البيانات ومكانها',
    content: [
      'خوادمنا موجودة في منطقة الشرق الأوسط (السعودية / الإمارات).',
      'لا نخزن بياناتك خارج نطاق المنطقة العربية.',
      'فترة الاحتفاظ بالبيانات: مدة الاشتراك + ٣٠ يوماً بعد الإلغاء.',
      'بعد ٣٠ يوماً من الإلغاء تُحذف البيانات نهائياً ما لم تطلب التصدير.',
    ],
  },
  {
    icon: Mail,
    title: 'مشاركة البيانات مع أطراف ثالثة',
    content: [
      'لا نبيع بياناتك لأي طرف ثالث أبداً.',
      'نشارك بيانات محدودة مع مزودي الخدمة (معالجة الدفع، البريد الإلكتروني).',
      'جميع مزودي الخدمة ملزمون باتفاقيات سرية صارمة.',
      'قد نكشف عن البيانات استجابةً لأوامر قانونية سارية.',
    ],
  },
  {
    icon: Shield,
    title: 'حقوقك',
    content: [
      'الوصول: طلب نسخة كاملة من بياناتك في أي وقت.',
      'التصحيح: تعديل بياناتك غير الصحيحة.',
      'الحذف: طلب حذف حسابك وجميع بياناتك.',
      'الاعتراض: الاعتراض على معالجة معينة لبياناتك.',
      'التصدير: تحميل بياناتك بصيغة قابلة للقراءة آلياً.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[var(--lp-bg)] text-[color:var(--lp-txt)]" dir="rtl">
      <MarketingHeader />

      {/* Hero */}
      <section className="pt-28 pb-12 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-gradient-to-b from-emerald-700/10 to-transparent blur-3xl" />
        </div>
        <FadeUp className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-sm text-emerald-300 mb-5">
            <Shield size={14} /> سياسة الخصوصية
          </div>
          <h1 className="text-4xl sm:text-5xl font-black mb-4">خصوصيتك أولويتنا</h1>
          <p className="text-[color:var(--lp-txt50)] max-w-xl mx-auto">
            نحن نحترم خصوصيتك بالكامل. هذه السياسة توضح كيف نجمع بياناتك ونحميها ونستخدمها.
          </p>
          <p className="text-xs text-[color:var(--lp-txt30)] mt-4">آخر تحديث: مارس ٢٠٢٦</p>
        </FadeUp>
      </section>

      {/* Highlights */}
      <section className="pb-12 px-6">
        <div className="mx-auto max-w-4xl">
          <FadeUp>
            <div className="grid sm:grid-cols-3 gap-4 rounded-3xl border border-emerald-500/20 bg-emerald-500/5 p-6">
              {[
                { icon: '🔒', title: 'لا بيع للبيانات', desc: 'بياناتك ملكك ولن تُباع' },
                { icon: '🇸🇦', title: 'خوادم محلية', desc: 'بيانات مخزنة في السعودية' },
                { icon: '✅', title: 'متوافق مع PDPL', desc: 'نلتزم بنظام حماية البيانات' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <span className="text-2xl">{item.icon}</span>
                  <div>
                    <p className="font-bold text-[color:var(--lp-txt)]">{item.title}</p>
                    <p className="text-[color:var(--lp-txt40)]">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </FadeUp>
        </div>
      </section>

      {/* Sections */}
      <section className="pb-24 px-6">
        <div className="mx-auto max-w-4xl space-y-6">
          {SECTIONS.map((sec, i) => (
            <FadeUp key={i} delay={i * 0.06}>
              <div className="rounded-2xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] overflow-hidden">
                <div className="flex items-center gap-3 p-6 pb-4 border-b border-[color:var(--lp-border)]">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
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

          {/* Contact section */}
          <FadeUp delay={0.3}>
            <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-6 text-center space-y-3">
              <p className="font-bold text-[color:var(--lp-txt)]">للاستفسار عن سياسة الخصوصية</p>
              <p className="text-sm text-[color:var(--lp-txt50)]">
                تواصل معنا على{' '}
                <a href="mailto:privacy@subrive.app" className="text-violet-400 hover:underline">privacy@subrive.app</a>
                {' '}أو عبر{' '}
                <a href="/contact" className="text-violet-400 hover:underline">نموذج التواصل</a>
              </p>
            </div>
          </FadeUp>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
