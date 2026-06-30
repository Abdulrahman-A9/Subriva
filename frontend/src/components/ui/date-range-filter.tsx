'use client';

import { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronDown, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type DateRange = {
  from: Date | null;
  to: Date | null;
  label: string;
};

export const ALL_TIME: DateRange = { from: null, to: null, label: 'كل الفترات' };

function startOf(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}
function endOf(date: Date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function buildPresets(): { label: string; from: Date; to: Date }[] {
  const now = new Date();
  const todayEnd = endOf(now);
  return [
    {
      label: 'اليوم',
      from: startOf(now),
      to: todayEnd,
    },
    {
      label: 'هذا الأسبوع',
      from: (() => {
        const d = startOf(now);
        d.setDate(d.getDate() - ((d.getDay() + 1) % 7)); // Saturday start (Saudi week)
        return d;
      })(),
      to: todayEnd,
    },
    {
      label: 'هذا الشهر',
      from: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
      to: todayEnd,
    },
    {
      label: 'الشهر الماضي',
      from: new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0),
      to: endOf(new Date(now.getFullYear(), now.getMonth(), 0)),
    },
    {
      label: 'آخر 3 أشهر',
      from: new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0),
      to: todayEnd,
    },
    {
      label: 'آخر 6 أشهر',
      from: new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0),
      to: todayEnd,
    },
    {
      label: 'هذا العام',
      from: new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0),
      to: todayEnd,
    },
    {
      label: 'العام الماضي',
      from: new Date(now.getFullYear() - 1, 0, 1, 0, 0, 0, 0),
      to: endOf(new Date(now.getFullYear() - 1, 11, 31)),
    },
  ];
}

interface Props {
  value: DateRange;
  onChange: (range: DateRange) => void;
  className?: string;
}

export default function DateRangeFilter({ value, onChange, className }: Props) {
  const [open, setOpen] = useState(false);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const PRESETS = buildPresets();

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const applyPreset = (p: { label: string; from: Date; to: Date }) => {
    onChange({ from: p.from, to: p.to, label: p.label });
    setOpen(false);
  };

  const applyCustom = () => {
    if (!customFrom || !customTo) return;
    const from = new Date(customFrom);
    from.setHours(0, 0, 0, 0);
    const to = new Date(customTo);
    to.setHours(23, 59, 59, 999);
    const label = `${customFrom} — ${customTo}`;
    onChange({ from, to, label });
    setOpen(false);
  };

  const clear = () => {
    onChange(ALL_TIME);
    setCustomFrom('');
    setCustomTo('');
    setOpen(false);
  };

  const hasActive = value.from !== null;

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors',
          hasActive
            ? 'border-primary bg-primary/10 text-primary'
            : 'border-border bg-card text-foreground hover:bg-muted'
        )}
      >
        <Calendar size={14} />
        <span className="max-w-[160px] truncate">{value.label}</span>
        {hasActive && (
          <button
            onClick={(e) => { e.stopPropagation(); clear(); }}
            className="rounded-full p-0.5 hover:bg-primary/20 transition-colors"
          >
            <X size={11} />
          </button>
        )}
        <ChevronDown size={12} className={cn('text-muted-foreground transition-transform shrink-0', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-72 rounded-2xl border border-border bg-card shadow-2xl p-3 space-y-2.5" style={{ right: 0 }}>
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1">فترات سريعة</p>

          {/* 4-column grid for presets */}
          <div className="grid grid-cols-2 gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => applyPreset(p)}
                className={cn(
                  'rounded-lg px-2.5 py-2 text-xs font-medium text-right transition-all',
                  value.label === p.label
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-muted/50 text-foreground hover:bg-muted'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom range */}
          <div className="border-t border-border pt-2.5 space-y-2">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1">نطاق مخصص</p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-muted-foreground">من</label>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-border bg-muted/30 px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">إلى</label>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-border bg-muted/30 px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={applyCustom}
                disabled={!customFrom || !customTo}
                className="flex-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-40 hover:bg-primary/90 transition-colors"
              >
                تطبيق
              </button>
              <button
                onClick={clear}
                className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted transition-colors flex items-center gap-1"
              >
                <X size={10} />
                مسح
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
