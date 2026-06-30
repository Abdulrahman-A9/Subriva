'use client';

import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Zap, Sun, Moon } from 'lucide-react';

const NAV = [
  { label: 'المنصة',   href: '#features' },
  { label: 'الباقات',  href: '#pricing' },
  { label: 'كيف تعمل', href: '#how' },
  { label: 'تواصل',    href: '#contact' },
];

export function MarketingHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const scrollTo = (href: string) => {
    setOpen(false);
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const isDark = theme === 'dark';

  return (
    <>
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
          scrolled ? 'backdrop-blur-xl border-b' : 'bg-transparent'
        }`}
        style={scrolled ? {
          backgroundColor: 'var(--lp-nav)',
          borderColor: 'var(--lp-nav-border)',
          boxShadow: '0 4px 24px rgba(0,0,0,0.12)',
        } : {}}
      >
        <div className="mx-auto max-w-7xl px-6 h-18 flex items-center justify-between py-4">
          {/* Logo */}
          <motion.div
            className="flex items-center gap-2.5 cursor-pointer"
            whileHover={{ scale: 1.03 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <div className="relative">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
                <Zap size={18} className="text-white" fill="white" />
              </div>
              <span
                className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-cyan-400 border-2 animate-pulse"
                style={{ borderColor: 'var(--lp-dot-border)' }}
              />
            </div>
            <span className="text-xl font-black tracking-tight" style={{ color: 'var(--lp-txt)' }}>
              SUBRIVE<span className="text-violet-400">.</span>
            </span>
          </motion.div>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((item, i) => (
              <motion.button
                key={item.href}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.08 }}
                onClick={() => scrollTo(item.href)}
                className="relative px-4 py-2 text-sm font-medium transition-colors group"
                style={{ color: 'var(--lp-txt70)' }}
                onMouseEnter={e => (e.currentTarget.style.color = 'var(--lp-txt)')}
                onMouseLeave={e => (e.currentTarget.style.color = 'var(--lp-txt70)')}
              >
                {item.label}
                <span className="absolute bottom-1 left-1/2 -translate-x-1/2 h-0.5 w-0 bg-violet-400 rounded-full transition-all duration-300 group-hover:w-4" />
              </motion.button>
            ))}
          </nav>

          {/* Right actions */}
          <div className="hidden md:flex items-center gap-2">
            {/* Theme toggle */}
            {mounted && (
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.93 }}
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                className="h-9 w-9 rounded-xl flex items-center justify-center transition-all"
                style={{
                  background: 'var(--lp-surface)',
                  border: '1px solid var(--lp-border)',
                  color: 'var(--lp-txt60)',
                }}
                aria-label="تبديل المظهر"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isDark ? (
                    <motion.span key="sun"
                      initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                      <Sun size={16} />
                    </motion.span>
                  ) : (
                    <motion.span key="moon"
                      initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                      <Moon size={16} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            )}

            <Link href="/login"
              className="text-sm font-medium px-4 py-2 transition-colors"
              style={{ color: 'var(--lp-txt70)' }}
            >
              تسجيل الدخول
            </Link>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
            >
              <button
                onClick={() => scrollTo('#contact')}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 transition-shadow"
              >
                ابدأ مجاناً
              </button>
            </motion.div>
          </div>

          {/* Mobile: theme toggle + hamburger */}
          <div className="md:hidden flex items-center gap-2">
            {mounted && (
              <button
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                className="h-9 w-9 rounded-xl flex items-center justify-center"
                style={{
                  background: 'var(--lp-surface)',
                  border: '1px solid var(--lp-border)',
                  color: 'var(--lp-txt60)',
                }}
              >
                {isDark ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            )}
            <button style={{ color: 'var(--lp-txt)' }} onClick={() => setOpen(v => !v)}>
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="fixed top-[66px] inset-x-0 z-40 backdrop-blur-xl border-b md:hidden overflow-hidden"
            style={{ backgroundColor: 'var(--lp-nav)', borderColor: 'var(--lp-nav-border)' }}
          >
            <div className="px-6 py-4 space-y-1">
              {NAV.map(item => (
                <button
                  key={item.href}
                  onClick={() => scrollTo(item.href)}
                  className="block w-full text-right px-4 py-3 rounded-xl text-sm font-medium transition-colors"
                  style={{ color: 'var(--lp-txt70)' }}
                >
                  {item.label}
                </button>
              ))}
              <div className="pt-3 flex flex-col gap-2">
                <Link href="/login" className="text-center py-3 text-sm" style={{ color: 'var(--lp-txt60)' }}>
                  تسجيل الدخول
                </Link>
                <button
                  onClick={() => scrollTo('#contact')}
                  className="py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold"
                >
                  ابدأ مجاناً
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
