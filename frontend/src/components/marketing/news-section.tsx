'use client';

import { motion } from 'framer-motion';
import { useRef, useState, useEffect } from 'react';
import { Calendar, Tag } from 'lucide-react';
import type { NewsItem } from '@/stores/platform-content.store';

function MediaBlock({ item }: { item: NewsItem }) {
  if (item.type === 'image' || item.type === 'image-text') {
    if (item.imageUrl) {
      return (
        <div className="w-full aspect-video rounded-xl overflow-hidden mb-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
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
      <div className="w-full aspect-video rounded-xl overflow-hidden mb-4">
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

export function NewsSection({ items }: { items: NewsItem[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted || !items || items.length === 0) return null;

  const visibleItems = items.filter(i => i.enabled !== false);
  if (visibleItems.length === 0) return null;

  return (
    <section ref={ref} className="py-24 relative" style={{ background: 'var(--lp-bg)' }}>
      {/* Header */}
      <div className="mx-auto max-w-7xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <span
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest uppercase px-3 py-1 rounded-full mb-4 border"
            style={{ color: 'var(--lp-txt40)', borderColor: 'var(--lp-border)', background: 'var(--lp-surface)' }}
          >
            <Calendar size={12} />
            آخر الأخبار
          </span>
          <h2 className="text-3xl sm:text-4xl font-black mb-3" style={{ color: 'var(--lp-txt)' }}>
            أخبار المنصة
          </h2>
          <p className="text-base max-w-xl mx-auto" style={{ color: 'var(--lp-txt50)' }}>
            آخر المستجدات والأخبار من فريق SUBRIVE
          </p>
        </motion.div>

        <div className={`grid gap-6 ${
          visibleItems.length === 1 ? 'grid-cols-1 max-w-xl mx-auto' :
          visibleItems.length === 2 ? 'grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto' :
          'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}>
          {visibleItems.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group rounded-2xl border overflow-hidden flex flex-col"
              style={{
                background: 'var(--lp-surface)',
                borderColor: 'var(--lp-border)',
              }}
            >
              {/* Accent bar */}
              <div className={`h-1 w-full bg-gradient-to-r ${item.color || 'from-violet-500 to-indigo-600'}`} />

              <div className="p-5 flex flex-col flex-1">
                {/* Badge + Date */}
                <div className="flex items-center justify-between mb-3">
                  {item.badge && (
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full bg-gradient-to-r ${item.color || 'from-violet-500 to-indigo-600'} text-white`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {item.date && (
                    <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--lp-txt30)' }}>
                      <Calendar size={11} />
                      {item.date}
                    </span>
                  )}
                </div>

                <MediaBlock item={item} />

                {(item.type !== 'image') && (
                  <>
                    <h3 className="text-base font-bold mb-2 group-hover:text-violet-400 transition-colors" style={{ color: 'var(--lp-txt)' }}>
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed flex-1" style={{ color: 'var(--lp-txt50)' }}>
                      {item.body}
                    </p>
                  </>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
