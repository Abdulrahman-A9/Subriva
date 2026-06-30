'use client';

import { useState, useEffect } from 'react';
import type { PartnerItem } from '@/stores/platform-content.store';

/* ─── Gradient palette for avatar fallback ─────────────────────────── */
const GRADIENTS = [
  'from-violet-600 to-indigo-600',
  'from-cyan-500 to-blue-600',
  'from-emerald-500 to-teal-600',
  'from-orange-500 to-rose-500',
  'from-pink-500 to-fuchsia-600',
  'from-amber-500 to-orange-600',
];

function PartnerCard({ partner, index }: { partner: PartnerItem; index: number }) {
  const grad = GRADIENTS[index % GRADIENTS.length];
  const initials = partner.name
    .split(/\s+/)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      className="flex-shrink-0 flex items-center gap-3 px-5 py-3 mx-3 rounded-2xl border transition-all duration-300 group"
      style={{
        background: 'var(--lp-surface)',
        borderColor: 'var(--lp-border)',
        boxShadow: '0 2px 16px -4px rgba(139,92,246,0.12)',
        minWidth: '160px',
        direction: 'rtl',   /* keep text RTL inside the LTR track */
      }}
    >
      {/* Logo / Avatar */}
      <div className="flex-shrink-0 w-10 h-10 rounded-xl overflow-hidden">
        {partner.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={partner.logoUrl}
            alt={partner.name}
            className="w-full h-full object-contain"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${grad} flex items-center justify-center`}
          >
            <span className="text-white font-black text-sm tracking-tight">{initials}</span>
          </div>
        )}
      </div>

      {/* Name & city */}
      <div className="min-w-0">
        <p
          className="text-sm font-bold truncate leading-tight group-hover:text-violet-400 transition-colors"
          style={{ color: 'var(--lp-txt)' }}
        >
          {partner.name}
        </p>
        {partner.city && (
          <p className="text-xs truncate" style={{ color: 'var(--lp-txt40)' }}>
            {partner.city}
          </p>
        )}
      </div>
    </div>
  );
}

interface PartnersStripProps {
  partners: PartnerItem[];
}

export function PartnersStrip({ partners }: PartnersStripProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted || !partners || partners.length === 0) return null;

  const visiblePartners = partners.filter(p => p.enabled !== false);
  if (visiblePartners.length === 0) return null;

  /* Duplicate 4× for a seamless loop */
  const repeated = [...visiblePartners, ...visiblePartners, ...visiblePartners, ...visiblePartners];
  /* Speed: each partner = 3s, min 18s */
  const duration = Math.max(visiblePartners.length * 3, 18);

  return (
    <section
      className="relative py-14 overflow-hidden"
      style={{ background: 'var(--lp-bg)', direction: 'ltr' /* lock to LTR so translateX is predictable */ }}
    >

      {/* Header — keep RTL for Arabic text */}
      <div className="text-center mb-8 px-6" style={{ direction: 'rtl' }}>
        <p
          className="text-xs font-semibold tracking-[0.2em] uppercase mb-1"
          style={{ color: 'var(--lp-txt30)' }}
        >
          أندية تثق بـ SUBRIVE
        </p>
        <div className="flex items-center justify-center gap-3">
          <div className="h-px w-16 bg-gradient-to-r from-violet-500/40 to-transparent" />
          <span className="text-sm font-bold" style={{ color: 'var(--lp-txt50)' }}>
            {visiblePartners.length}+ نادٍ شريك
          </span>
          <div className="h-px w-16 bg-gradient-to-l from-violet-500/40 to-transparent" />
        </div>
      </div>

      {/* Fade masks on edges */}
      <div
        className="absolute inset-y-0 left-0 w-32 z-10 pointer-events-none"
        style={{ background: 'linear-gradient(to right, var(--lp-bg) 0%, transparent 100%)' }}
      />
      <div
        className="absolute inset-y-0 right-0 w-32 z-10 pointer-events-none"
        style={{ background: 'linear-gradient(to left, var(--lp-bg) 0%, transparent 100%)' }}
      />

      {/* Scrolling track — LTR so items flow left→right in DOM, animation moves right→left visually */}
      <div
        className="flex items-center"
        style={{
          animation: `partners-scroll ${duration}s linear infinite`,
          width: 'max-content',
          willChange: 'transform',
        }}
        onMouseEnter={e => (e.currentTarget.style.animationPlayState = 'paused')}
        onMouseLeave={e => (e.currentTarget.style.animationPlayState = 'running')}
      >
        {repeated.map((partner, i) => (
          <PartnerCard key={`${partner.id}-${i}`} partner={partner} index={i} />
        ))}
      </div>

      {/* Keyframe: slide entire track leftward; -50% lands on the identical second half → seamless loop */}
      <style>{`
        @keyframes partners-scroll {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </section>
  );
}
