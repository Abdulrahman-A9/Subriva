'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, useInView } from 'framer-motion';
import { Megaphone } from 'lucide-react';import type { AnnouncementItem } from '@/stores/platform-content.store';

function MediaBlock({ item }: { item: AnnouncementItem }) {
  if (item.type === 'image' || item.type === 'image-text') {
    if (item.imageUrl) {
      return (
        <div className="w-full rounded-xl overflow-hidden mb-4" style={{ maxHeight: '280px' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" style={{ maxHeight: '280px' }} />
        </div>
      );
    }
    return null;
  }
  if ((item.type === 'video' || item.type === 'video-text') && item.videoUrl) {
    const isYT = item.videoUrl.includes('youtube') || item.videoUrl.includes('youtu.be');
    const iframeSrc = isYT
      ? item.videoUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'www.youtube.com/embed/')
      : item.videoUrl;
    return (
      <div className="w-full rounded-xl overflow-hidden mb-4" style={{ height: '220px' }}>
        {isYT ? (
          <iframe src={iframeSrc} className="w-full h-full" allowFullScreen title={item.title} />
        ) : (
          <video src={item.videoUrl} className="w-full h-full object-cover" controls />
        )}
      </div>
    );
  }
  return null;
}

function AnnouncementCard({ item }: { item: AnnouncementItem }) {
  return (
    <div
      className="h-full rounded-2xl border overflow-hidden flex flex-col select-none"
      style={{
        background: 'var(--lp-surface)',
        borderColor: 'transparent',
        boxShadow: '0 20px 60px -12px rgba(124,58,237,0.25), 0 0 0 1px rgba(124,58,237,0.2)',
      }}
    >
      {/* Top gradient bar */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${item.color || 'from-violet-500 to-indigo-600'}`} />

      <div className="p-6 flex flex-col flex-1">
        {item.badge && (
          <span
            className={`self-start text-xs font-bold px-3 py-1 rounded-full bg-gradient-to-r ${item.color || 'from-violet-500 to-indigo-600'} text-white mb-4`}
          >
            {item.badge}
          </span>
        )}

        <MediaBlock item={item} />

        {item.type !== 'image' && (
          <>
            <h3 className="text-lg font-black mb-2" style={{ color: 'var(--lp-txt)' }}>
              {item.title}
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--lp-txt50)' }}>
              {item.body}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export function AnnouncementsCarousel({ items }: { items: AnnouncementItem[] }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, { once: true, margin: '-80px' });
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Filter disabled items first so callbacks see the correct count
  const visibleItems = (items ?? []).filter(i => i.enabled !== false);
  const visibleTotal = visibleItems.length;

  useEffect(() => setMounted(true), []);

  const next = useCallback(() => setCurrent(c => (c + 1) % visibleTotal), [visibleTotal]);
  const prev = useCallback(() => setCurrent(c => (c - 1 + visibleTotal) % visibleTotal), [visibleTotal]);

  // Auto-advance
  useEffect(() => {
    if (visibleTotal <= 1 || paused) return;
    const t = setInterval(next, 4000);
    return () => clearInterval(t);
  }, [next, visibleTotal, paused]);

  if (!mounted || visibleTotal === 0) return null;

  // Single card — no carousel needed
  if (visibleTotal === 1) {
    return (
      <section ref={sectionRef} className="py-24" style={{ background: 'var(--lp-contact-to)' }}>
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeader inView={inView} />
          <div className="max-w-xl mx-auto">
            <AnnouncementCard item={visibleItems[0]} />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="py-24 relative overflow-hidden"
      style={{ background: 'var(--lp-contact-to)' }}
    >
      {/* bg glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] blur-[120px] bg-violet-600/10 rounded-full" />
      </div>

      <div className="mx-auto max-w-7xl px-6 relative">
        <SectionHeader inView={inView} />

        {/* Carousel wrapper */}
        <div
          className="relative max-w-2xl mx-auto"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="overflow-hidden">
            <motion.div
              className="flex"
              animate={{ x: `calc(${-current} * 100%)` }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.08}
              onDragEnd={(_, info) => {
                if (info.offset.x < -50) next();
                else if (info.offset.x > 50) prev();
              }}
              style={{ cursor: 'grab' }}
            >
              {visibleItems.map((item, i) => (
                <div
                  key={item.id}
                  className="flex-shrink-0 w-full"
                  onClick={() => setCurrent(i)}
                >
                  <AnnouncementCard item={item} />
                </div>
              ))}
            </motion.div>
          </div>
        </div>

        {/* Dots */}
        <div className="flex items-center justify-center gap-2 mt-6 max-w-2xl mx-auto">
          {visibleItems.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className="rounded-full transition-all"
              style={{
                width: i === current ? 24 : 8,
                height: 8,
                background: i === current ? 'var(--lp-txt)' : 'var(--lp-txt20)',
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function SectionHeader({ inView }: { inView: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6 }}
      className="text-center mb-12"
    >
      <span
        className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest uppercase px-3 py-1 rounded-full mb-4 border"
        style={{ color: 'var(--lp-txt40)', borderColor: 'var(--lp-border)', background: 'var(--lp-surface)' }}
      >
        <Megaphone size={12} />
        العروض والإعلانات
      </span>
      <h2 className="text-3xl sm:text-4xl font-black mb-3" style={{ color: 'var(--lp-txt)' }}>
        أحدث الإعلانات
      </h2>
      <p className="text-base max-w-xl mx-auto" style={{ color: 'var(--lp-txt50)' }}>
        لا تفوّت أحدث العروض والفرص الحصرية من SUBRIVE
      </p>
    </motion.div>
  );
}
