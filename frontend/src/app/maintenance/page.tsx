'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Wrench, RefreshCw, Clock, MessageCircle, CheckCircle2 } from 'lucide-react';

// Estimated restoration time — adjust as needed
const ESTIMATED_DONE = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours from now

function pad(n: number) { return String(n).padStart(2, '0'); }

function useCountdown(target: Date) {
  const [diff, setDiff] = useState(() => Math.max(0, target.getTime() - Date.now()));

  useEffect(() => {
    const t = setInterval(() => {
      setDiff(Math.max(0, target.getTime() - Date.now()));
    }, 1000);
    return () => clearInterval(t);
  }, [target]);

  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return { h, m, s, done: diff === 0 };
}

const STEPS = [
  { label: 'نسخ احتياطي للبيانات',        done: true  },
  { label: 'تحديث قاعدة البيانات',         done: true  },
  { label: 'نشر الإصدار الجديد',          done: false },
  { label: 'اختبار النظام والتحقق',       done: false },
];

export default function MaintenancePage() {
  const { h, m, s, done } = useCountdown(ESTIMATED_DONE);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => { window.location.reload(); }, 1000);
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-16 text-foreground font-arabic"
    >
      {/* Animated gears / icon */}
      <motion.div
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        className="mb-8 text-primary"
      >
        <Wrench size={52} strokeWidth={1.5} />
      </motion.div>

      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="text-center space-y-3 mb-10"
      >
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
          النظام قيد الصيانة
        </h1>
        <p className="text-base text-muted-foreground max-w-md mx-auto leading-relaxed">
          نعمل الآن على تحديث المنصة لتقديم تجربة أفضل لك.
          سنعود قريباً بميزات جديدة وأداء محسّن.
        </p>
      </motion.div>

      {/* Countdown */}
      {!done ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-10"
        >
          <p className="text-center text-xs text-muted-foreground mb-3 flex items-center justify-center gap-1.5">
            <Clock size={12} />
            الوقت المتبقي المتوقع
          </p>
          <div className="flex items-center gap-3" dir="ltr">
            {[
              { val: pad(h), label: 'ساعات' },
              { val: ':', label: null },
              { val: pad(m), label: 'دقائق' },
              { val: ':', label: null },
              { val: pad(s), label: 'ثواني' },
            ].map((unit, i) =>
              unit.label === null ? (
                <span key={i} className="text-3xl font-black text-muted-foreground pb-4">:</span>
              ) : (
                <div key={i} className="flex flex-col items-center">
                  <div className="rounded-xl border border-border bg-card shadow-sm w-16 h-16 flex items-center justify-center">
                    <span className="text-2xl font-black font-mono tabular-nums text-foreground">
                      {unit.val}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground mt-1.5">{unit.label}</span>
                </div>
              )
            )}
          </div>
        </motion.div>
      ) : (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-10 text-success font-semibold text-center"
        >
          🎉 الصيانة انتهت! انقر على تحديث الصفحة أدناه.
        </motion.p>
      )}

      {/* Progress steps */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="rounded-2xl border border-border bg-card p-5 w-full max-w-sm mb-8 space-y-3"
      >
        <p className="text-xs font-semibold text-muted-foreground mb-1">حالة العمليات</p>
        {STEPS.map((step, i) => (
          <div key={i} className="flex items-center gap-3">
            {step.done ? (
              <CheckCircle2 size={16} className="text-success shrink-0" />
            ) : (
              <motion.div
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1.2, repeat: Infinity }}
                className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin shrink-0"
              />
            )}
            <span className={step.done ? 'text-sm text-muted-foreground line-through' : 'text-sm text-foreground'}>
              {step.label}
            </span>
          </div>
        ))}
      </motion.div>

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="flex flex-col sm:flex-row gap-3 w-full max-w-xs"
      >
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-all flex-1"
        >
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          تحديث الصفحة
        </button>
        <a
          href="https://wa.me/966500000000"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-medium text-foreground hover:bg-muted transition-colors flex-1"
        >
          <MessageCircle size={14} />
          تواصل معنا
        </a>
      </motion.div>

      {/* Footer */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-12 text-xs text-muted-foreground text-center"
      >
        © {new Date().getFullYear()} SUBRIVE — منصة إدارة الأندية الرياضية
      </motion.p>
    </div>
  );
}
