'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, RefreshCw, CheckCircle2, ArrowLeft, Clock, AlertCircle, Inbox } from 'lucide-react';
import Link from 'next/link';

const TIPS = [
  { icon: Inbox, text: 'تحقق من مجلد البريد الوارد أولاً' },
  { icon: AlertCircle, text: 'قد يكون البريد في مجلد Spam أو Junk' },
  { icon: Clock, text: 'قد يستغرق الوصول حتى ٢ دقيقة' },
  { icon: Mail, text: 'تأكد من صحة عنوان بريدك الإلكتروني' },
];

const COOLDOWN_SEC = 60;

function VerifyEmailContent() {
  const params = useSearchParams();
  const email = params.get('email') ?? '';

  const [cooldown, setCooldown] = useState(0);
  const [sending, setSending] = useState(false);
  const [sentCount, setSentCount] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function handleResend() {
    setSending(true);
    await new Promise(r => setTimeout(r, 1200));
    setSending(false);
    setSentCount(c => c + 1);
    setCooldown(COOLDOWN_SEC);
  }

  const masked = email
    ? email.replace(/(.{2})(.*)(@.*)/, (_m, a, _b, c) => `${a}${'•'.repeat(Math.min(5, _b.length))}${c}`)
    : '';

  return (
    <div className="w-full max-w-md mx-auto px-4" dir="rtl">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="rounded-2xl border border-[color:var(--lp-border)] bg-[var(--lp-surface)] p-8 text-center shadow-xl shadow-black/20"
      >
        {/* Icon */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
          className="mx-auto mb-6 w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500/20 to-indigo-600/20 border border-violet-500/20 flex items-center justify-center"
        >
          <Mail size={36} className="text-violet-400" />
        </motion.div>

        <h1 className="text-2xl font-black mb-2 text-[color:var(--lp-txt)]">تحقق من بريدك الإلكتروني</h1>

        <p className="text-sm text-[color:var(--lp-txt50)] mb-1">
          أرسلنا رابط التحقق إلى
        </p>

        {masked && (
          <p className="font-mono font-bold text-violet-300 text-sm mb-6" dir="ltr">{masked}</p>
        )}

        {/* Resent badge */}
        <AnimatePresence>
          {sentCount > 0 && (
            <motion.div
              key={sentCount}
              initial={{ opacity: 0, scale: 0.9, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="mb-4 inline-flex items-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-4 py-1.5 text-xs text-emerald-400"
            >
              <CheckCircle2 size={12} />
              تم إعادة الإرسال ({sentCount}) — تحقق من بريدك
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tips */}
        <div className="mb-6 rounded-xl border border-[color:var(--lp-border)] bg-[var(--lp-bg)] p-4 text-right space-y-3">
          {TIPS.map((tip, i) => (
            <div key={i} className="flex items-center gap-3 text-sm text-[color:var(--lp-txt60)]">
              <tip.icon size={14} className="text-[color:var(--lp-txt30)] flex-shrink-0" />
              <span>{tip.text}</span>
            </div>
          ))}
        </div>

        {/* Resend button */}
        <button
          onClick={handleResend}
          disabled={sending || cooldown > 0}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 py-3 text-sm font-bold text-white transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mb-4"
        >
          <RefreshCw size={15} className={sending ? 'animate-spin' : ''} />
          {sending
            ? 'جاري الإرسال...'
            : cooldown > 0
              ? `إعادة الإرسال بعد ${cooldown}ث`
              : 'إعادة إرسال رابط التحقق'}
        </button>

        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-sm text-[color:var(--lp-txt40)] hover:text-[color:var(--lp-txt)] transition-colors"
        >
          <ArrowLeft size={14} />
          العودة لتسجيل الدخول
        </Link>
      </motion.div>

      {/* Wrong email? */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="text-center text-sm text-[color:var(--lp-txt30)] mt-5"
      >
        بريد خاطئ؟{' '}
        <Link href="/register" className="text-violet-400 hover:underline">
          أنشئ حساباً جديداً
        </Link>
      </motion.p>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
      </div>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
