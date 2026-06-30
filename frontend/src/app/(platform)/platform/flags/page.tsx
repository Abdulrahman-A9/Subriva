'use client';

import { motion } from 'framer-motion';
import { Flag, Globe, CreditCard, Users, Layout, AlertTriangle } from 'lucide-react';
import { showToast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { usePlatformContent, type FeatureFlag } from '@/stores/platform-content.store';

const CATEGORY_META: Record<FeatureFlag['category'], { label: string; icon: React.ElementType; color: string }> = {
  landing:  { label: 'الصفحة التسويقية', icon: Layout,     color: 'text-violet-500' },
  platform: { label: 'المنصة',           icon: Globe,      color: 'text-amber-500'  },
  member:   { label: 'الأعضاء',          icon: Users,      color: 'text-cyan-500'   },
  billing:  { label: 'الفوترة',          icon: CreditCard, color: 'text-emerald-500'},
};

function FlagCard({ flag, onToggle }: { flag: FeatureFlag; onToggle: () => void }) {
  const meta = CATEGORY_META[flag.category];
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'flex items-center justify-between gap-4 rounded-xl border p-4 transition-colors',
        flag.enabled ? 'border-border bg-card' : 'border-border/50 bg-muted/20',
      )}
    >
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <div className={cn('mt-0.5 shrink-0', flag.enabled ? meta.color : 'text-muted-foreground/40')}>
          <meta.icon size={16} />
        </div>
        <div className="min-w-0">
          <p className={cn('text-sm font-medium truncate', flag.enabled ? 'text-foreground' : 'text-muted-foreground')}>{flag.label}</p>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{flag.description}</p>
          <span className={cn('inline-block mt-1.5 text-[10px] px-2 py-0.5 rounded-full font-medium', meta.color, 'bg-current/5')}>
            {meta.label}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span className={cn('text-xs font-medium', flag.enabled ? 'text-emerald-600' : 'text-muted-foreground/50')}>
          {flag.enabled ? 'مفعّل' : 'معطّل'}
        </span>
        <button
          onClick={onToggle}
          className={cn('relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none',
            flag.enabled ? 'bg-amber-500' : 'bg-border')}
        >
          <motion.span
            layout
            className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm"
            animate={{ left: flag.enabled ? '1.5rem' : '0.25rem' }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          />
        </button>
      </div>
    </motion.div>
  );
}

export default function FeatureFlagsPage() {
  const { flags, toggleFlag } = usePlatformContent();

  const handleToggle = (flag: FeatureFlag) => {
    if (flag.id === 'fl9' && !flag.enabled) {
      if (!confirm('سيتم تفعيل وضع الصيانة وسيُوقف الصفحة الرئيسية للزوار. متأكد؟')) return;
    }
    toggleFlag(flag.id);
    showToast(`${flag.label} — ${!flag.enabled ? 'تم التفعيل' : 'تم التعطيل'}`);
  };

  const grouped = (Object.keys(CATEGORY_META) as FeatureFlag['category'][]).map(cat => ({
    cat,
    meta: CATEGORY_META[cat],
    items: flags.filter(f => f.category === cat),
  }));

  const enabledCount = flags.filter(f => f.enabled).length;

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
          <Flag size={20} className="text-amber-500" />
          Feature Flags — مفاتيح المميزات
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">تشغيل وإيقاف مميزات المنصة بدون نشر جديد</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-black text-amber-500">{enabledCount}</p>
          <p className="text-xs text-muted-foreground mt-1">مميزات مفعّلة</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-black text-muted-foreground">{flags.length - enabledCount}</p>
          <p className="text-xs text-muted-foreground mt-1">مميزات معطّلة</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-black text-foreground">{flags.length}</p>
          <p className="text-xs text-muted-foreground mt-1">إجمالي المفاتيح</p>
        </div>
      </div>

      {/* Warning for maintenance */}
      {flags.find(f => f.id === 'fl9')?.enabled && (
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
          className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/5 p-3">
          <AlertTriangle size={15} className="text-red-500 shrink-0 mt-0.5" />
          <p className="text-xs text-red-600">⚠️ وضع الصيانة مفعّل — الصفحة الرئيسية غير متاحة للزوار حالياً</p>
        </motion.div>
      )}

      {/* Grouped flags */}
      {grouped.map(({ cat, meta, items }) => (
        <div key={cat} className="space-y-2">
          <div className="flex items-center gap-2 pb-1 border-b border-border">
            <meta.icon size={14} className={meta.color} />
            <h3 className="text-sm font-semibold text-foreground">{meta.label}</h3>
            <span className="text-xs text-muted-foreground">({items.filter(f => f.enabled).length}/{items.length})</span>
          </div>
          <div className="space-y-2">
            {items.map(flag => (
              <FlagCard key={flag.id} flag={flag} onToggle={() => handleToggle(flag)} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
