'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Home, ArrowRight, Dumbbell, LayoutDashboard, Users } from 'lucide-react';
import { MarketingHeader } from '@/components/marketing/header';
import { MarketingFooter } from '@/components/marketing/footer';

const LINKS = [
  { href: '/',           icon: Home,            label: 'الصفحة الرئيسية' },
  { href: '/dashboard',  icon: LayoutDashboard, label: 'لوحة التحكم' },
  { href: '/members',    icon: Users,           label: 'إدارة الأعضاء' },
];

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[var(--lp-bg)] text-[color:var(--lp-txt)] flex flex-col" dir="rtl">
      <MarketingHeader />

      <main className="flex-1 flex items-center justify-center px-6 relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-gradient-radial from-violet-700/12 to-transparent blur-3xl" />
        </div>

        <div className="relative text-center max-w-lg w-full">
          {/* Animated 404 number */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="mb-6"
          >
            <div className="relative inline-block">
              <span className="text-[120px] sm:text-[160px] font-black leading-none select-none bg-gradient-to-b from-[color:var(--lp-txt)] to-[color:var(--lp-txt20)] bg-clip-text text-transparent">
                404
              </span>
              <motion.div
                animate={{ rotate: [0, -10, 10, -6, 6, 0] }}
                transition={{ duration: 1.2, delay: 0.7, ease: 'easeInOut' }}
                className="absolute -top-4 -left-4 w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-indigo-600/20 border border-violet-500/30 flex items-center justify-center"
              >
                <Dumbbell size={24} className="text-violet-400" />
              </motion.div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="space-y-3 mb-10"
          >
            <h1 className="text-2xl sm:text-3xl font-black text-[color:var(--lp-txt)]">
              هذه الصفحة غير موجودة
            </h1>
            <p className="text-[color:var(--lp-txt50)] text-sm leading-relaxed max-w-sm mx-auto">
              يبدو أن الرابط الذي أتيت منه لا يؤدي إلى أي مكان. ربما تم نقل الصفحة أو حذفها.
            </p>
          </motion.div>

          {/* Quick links */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.45 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-10"
          >
            <Link
              href="/"
              className="flex items-center gap-2 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 px-6 py-3 text-sm font-bold text-white hover:opacity-90 transition-all active:scale-[0.97]"
            >
              <Home size={15} />
              الصفحة الرئيسية
            </Link>
            <Link
              href="/dashboard"
              className="flex items-center gap-2 rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] px-6 py-3 text-sm font-medium text-[color:var(--lp-txt70)] hover:border-[color:var(--lp-border-m)] hover:text-[color:var(--lp-txt)] transition-all"
            >
              <LayoutDashboard size={15} />
              لوحة التحكم
            </Link>
          </motion.div>

          {/* Secondary links */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="flex items-center justify-center gap-6 text-xs text-[color:var(--lp-txt30)]"
          >
            {LINKS.map(l => (
              <Link key={l.href} href={l.href} className="flex items-center gap-1 hover:text-[color:var(--lp-txt50)] transition-colors">
                <ArrowRight size={11} />
                {l.label}
              </Link>
            ))}
          </motion.div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
