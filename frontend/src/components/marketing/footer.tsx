'use client';

import { motion } from 'framer-motion';
import { Zap, Twitter, Linkedin, Instagram, Mail, Phone, MapPin } from 'lucide-react';

const LINKS = {
  المنصة: ['الميزات', 'الباقات', 'كيف تعمل', 'الأسئلة الشائعة'],
  الشركة: ['من نحن', 'الشركاء', 'المدونة', 'الوظائف'],
  الدعم: ['مركز المساعدة', 'توثيق API', 'حالة الخدمة', 'تواصل معنا'],
};

export function MarketingFooter() {
  return (
    <footer
      className="relative overflow-hidden"
      style={{
        background: 'var(--lp-contact-to)',
        borderTop: '1px solid var(--lp-border)',
      }}
    >
      {/* Ambient glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[1px] bg-gradient-to-r from-transparent via-violet-500/50 to-transparent" />

      <div className="mx-auto max-w-7xl px-6 pt-16 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          {/* Brand column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
                <Zap size={18} className="text-white" fill="white" />
              </div>
              <span className="text-xl font-black tracking-tight" style={{ color: 'var(--lp-txt)' }}>
                SUBRIVE<span className="text-violet-400">.</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed max-w-xs" style={{ color: 'var(--lp-txt50)' }}>
              منصة إدارة الأندية الرياضية الأذكى في المملكة. تقنية حديثة تُبسّط العمليات وتُضخّم النمو.
            </p>
            <div className="flex items-center gap-3 pt-2">
              {[Twitter, Linkedin, Instagram].map((Icon, i) => (
                <motion.a
                  key={i}
                  href="#"
                  whileHover={{ scale: 1.15, y: -2 }}
                  className="h-9 w-9 rounded-lg flex items-center justify-center hover:text-violet-400 transition-colors"
                  style={{
                    background: 'var(--lp-surface)',
                    border: '1px solid var(--lp-border)',
                    color: 'var(--lp-txt40)',
                  }}
                >
                  <Icon size={16} />
                </motion.a>
              ))}
            </div>
            <div className="space-y-2 pt-2">
              <a
                href="mailto:support@subrive.sa"
                className="flex items-center gap-2 text-xs transition-colors hover:opacity-80"
                style={{ color: 'var(--lp-txt40)' }}
              >
                <Mail size={13} className="text-violet-400" />
                support@subrive.sa
              </a>
              <a
                href="tel:+966500000000"
                className="flex items-center gap-2 text-xs transition-colors hover:opacity-80"
                style={{ color: 'var(--lp-txt40)' }}
              >
                <Phone size={13} className="text-violet-400" />
                +966 50 000 0000
              </a>
              <span className="flex items-center gap-2 text-xs" style={{ color: 'var(--lp-txt40)' }}>
                <MapPin size={13} className="text-violet-400" />
                الرياض، المملكة العربية السعودية
              </span>
            </div>
          </div>

          {/* Links columns */}
          {Object.entries(LINKS).map(([category, links]) => (
            <div key={category} className="space-y-4">
              <h4
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: 'var(--lp-txt80)' }}
              >
                {category}
              </h4>
              <ul className="space-y-2.5">
                {links.map(link => (
                  <li key={link}>
                    <a
                      href="#"
                      className="text-sm transition-colors hover:opacity-80"
                      style={{ color: 'var(--lp-txt40)' }}
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div
          className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4"
          style={{ borderTop: '1px solid var(--lp-border)' }}
        >
          <p className="text-xs" style={{ color: 'var(--lp-txt30)' }}>
            © {new Date().getFullYear()} SUBRIVE. جميع الحقوق محفوظة.
          </p>
          <div className="flex items-center gap-6">
            {['سياسة الخصوصية', 'شروط الاستخدام', 'ملفات تعريف الارتباط'].map(t => (
              <a
                key={t}
                href="#"
                className="text-xs transition-colors hover:opacity-70"
                style={{ color: 'var(--lp-txt30)' }}
              >
                {t}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
