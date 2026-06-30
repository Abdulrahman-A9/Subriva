'use client';

import { useState } from 'react';
import { X, Megaphone, AlertCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { MOCK_ANNOUNCEMENTS } from '@/lib/mock-data';
import type { AnnouncementAudience } from '@atlascore/shared';

interface Props {
  audience: AnnouncementAudience; // 'STAFF' | 'MEMBERS' | 'ALL'
}

export function AnnouncementBanner({ audience }: Props) {
  const { isGuest } = useAuthStore();
  const now = new Date();

  const { data: apiData } = useQuery({
    queryKey: ['announcements-banner', audience],
    queryFn:  () => apiClient.announcements.list(),
    staleTime: 60_000,
    refetchInterval: 120_000,
    enabled: !isGuest,
  });

  // Use real API data or mock fallback for guests
  const allAnnouncements = isGuest
    ? MOCK_ANNOUNCEMENTS
    : (apiData?.results ?? []);

  // Filter active announcements relevant to this audience
  const relevant = allAnnouncements.filter(a => {
    if (!a.is_active) return false;
    if (a.ends_at && new Date(a.ends_at) < now) return false;
    return a.audience === 'ALL' || a.audience === audience;
  });

  const [dismissed, setDismissed] = useState<string[]>([]);
  const visible = relevant.filter(a => !dismissed.includes(a.id));

  if (visible.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5 px-0 mb-2">
      {visible.map(ann => (
        <div
          key={ann.id}
          className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm ${
            ann.priority === 'HIGH'
              ? 'bg-red-50 border border-red-200 dark:bg-red-900/20 dark:border-red-800'
              : ann.priority === 'NORMAL'
              ? 'bg-blue-50 border border-blue-200 dark:bg-blue-900/20 dark:border-blue-800'
              : 'bg-muted border border-border'
          }`}
        >
          <span className={`mt-0.5 shrink-0 ${
            ann.priority === 'HIGH'
              ? 'text-red-600 dark:text-red-400'
              : ann.priority === 'NORMAL'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-muted-foreground'
          }`}>
            {ann.priority === 'HIGH' ? <AlertCircle size={16} /> : <Megaphone size={16} />}
          </span>
          <div className="flex-1 min-w-0">
            <span className={`font-semibold ${
              ann.priority === 'HIGH'
                ? 'text-red-700 dark:text-red-300'
                : ann.priority === 'NORMAL'
                ? 'text-blue-700 dark:text-blue-300'
                : 'text-foreground'
            }`}>
              {ann.title}
            </span>
            {ann.body && (
              <span className={`mx-2 ${
                ann.priority === 'HIGH'
                  ? 'text-red-600 dark:text-red-400'
                  : ann.priority === 'NORMAL'
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-muted-foreground'
              }`}>
                {ann.body}
              </span>
            )}
          </div>
          <button
            onClick={() => setDismissed(prev => [...prev, ann.id])}
            className="shrink-0 text-muted-foreground hover:text-foreground transition-colors mt-0.5"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

interface Props {
  audience: AnnouncementAudience; // 'STAFF' | 'MEMBERS' | 'ALL'
}

