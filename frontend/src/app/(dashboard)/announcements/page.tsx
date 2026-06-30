'use client';

import { useState } from 'react';
import { Megaphone, Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import { Globe, Users, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MOCK_ANNOUNCEMENTS } from '@/lib/mock-data';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import type { Announcement, AnnouncementAudience, AnnouncementPriority } from '@atlascore/shared';
import FeatureGate from '@/components/ui/feature-gate';

const AUDIENCE_MAP: Record<AnnouncementAudience, { label: string; icon: React.ReactNode; className: string }> = {
  ALL:     { label: 'الكل',       icon: <Globe size={13} />,    className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  STAFF:   { label: 'الموظفون',  icon: <UserCog size={13} />, className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
  MEMBERS: { label: 'الأعضاء',   icon: <Users size={13} />,   className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
};

const PRIORITY_MAP: Record<AnnouncementPriority, { label: string; className: string }> = {
  HIGH:   { label: 'عاجل',   className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  NORMAL: { label: 'عادي',   className: 'bg-muted text-muted-foreground' },
  LOW:    { label: 'منخفض',  className: 'bg-muted/50 text-muted-foreground' },
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function AnnouncementsPage() {
  const qc = useQueryClient();
  const { isGuest } = useAuthStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    body: '',
    audience: 'ALL' as AnnouncementAudience,
    priority: 'NORMAL' as AnnouncementPriority,
    ends_at: '',
  });

  // ── Fetch announcements ─────────────────────────────────────────────────────
  const { data: annData } = useQuery({
    queryKey: ['announcements'],
    queryFn: (): Promise<{ results: Announcement[] }> =>
      isGuest
        ? Promise.resolve({ results: MOCK_ANNOUNCEMENTS as Announcement[] })
        : apiClient.announcements.list() as Promise<{ results: Announcement[] }>,
  });
  const announcements: Announcement[] = annData?.results ?? [];

  const active   = announcements.filter(a => a.is_active);
  const inactive = announcements.filter(a => !a.is_active);

  // ── Create mutation ─────────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: (data: { title: string; body: string; audience: string; priority: string; ends_at?: string | null }) =>
      isGuest
        ? Promise.resolve({ id: `ann-${Date.now()}`, ...data, is_active: true, starts_at: new Date().toISOString(), created_at: new Date().toISOString() } as unknown as Announcement)
        : apiClient.announcements.create(data),
    onSuccess: () => {
      toast.success('تم إضافة الإعلان وسيظهر فوراً للمعنيين');
      qc.invalidateQueries({ queryKey: ['announcements'] });
      setShowForm(false);
      setForm({ title: '', body: '', audience: 'ALL', priority: 'NORMAL', ends_at: '' });
    },
    onError: (err: unknown) => toast.error((err as { message?: string })?.message ?? 'فشل نشر الإعلان'),
  });

  // ── Toggle active mutation ──────────────────────────────────────────────────
  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      isGuest
        ? Promise.resolve({} as Announcement)
        : apiClient.announcements.update(id, { is_active }),
    onSuccess: () => {
      toast.success('تم تحديث حالة الإعلان');
      qc.invalidateQueries({ queryKey: ['announcements'] });
    },
    onError: () => toast.error('فشل تحديث الحالة'),
  });

  // ── Delete mutation ─────────────────────────────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      isGuest
        ? Promise.resolve()
        : apiClient.announcements.delete(id),
    onSuccess: () => {
      toast.info('تم حذف الإعلان');
      qc.invalidateQueries({ queryKey: ['announcements'] });
    },
    onError: () => toast.error('فشل حذف الإعلان'),
  });

  const addAnnouncement = () => {
    if (!form.title.trim() || !form.body.trim()) {
      toast.error('العنوان والمحتوى مطلوبان');
      return;
    }
    createMutation.mutate({
      title:    form.title,
      body:     form.body,
      audience: form.audience,
      priority: form.priority,
      ends_at:  form.ends_at ? new Date(form.ends_at).toISOString() : null,
    });
  };

  const AnnouncementCard = ({ ann }: { ann: Announcement }) => {
    const audience = AUDIENCE_MAP[ann.audience];
    const priority = PRIORITY_MAP[ann.priority];
    return (
      <div className={`rounded-xl border bg-card p-4 space-y-2 ${ann.is_active ? 'border-border' : 'border-border opacity-60'}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${audience.className}`}>
                {audience.icon}
                {audience.label}
              </span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${priority.className}`}>
                {priority.label}
              </span>
              {!ann.is_active && (
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">موقوف</span>
              )}
            </div>
            <p className="text-sm font-semibold text-foreground">{ann.title}</p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{ann.body}</p>
          </div>
          <div className="flex gap-1 shrink-0">
            <button
              onClick={() => toggleMutation.mutate({ id: ann.id, is_active: !ann.is_active })}
              disabled={toggleMutation.isPending}
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              title={ann.is_active ? 'إخفاء' : 'إظهار'}
            >
              {ann.is_active ? <Eye size={15} /> : <EyeOff size={15} />}
            </button>
            <button
              onClick={() => deleteMutation.mutate(ann.id)}
              disabled={deleteMutation.isPending}
              className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-muted/50 transition-colors"
              title="حذف"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1 border-t border-border">
          <span>أُضيف: {formatDate(ann.created_at)}</span>
          {ann.ends_at && <span>ينتهي: {formatDate(ann.ends_at)}</span>}
        </div>
      </div>
    );
  };

  return (
    <FeatureGate feature="announcements">
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">الإعلانات</h1>
          <p className="text-sm text-muted-foreground mt-0.5">أضف إعلانات تظهر للموظفين والأعضاء عند دخولهم</p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus size={15} />
          إعلان جديد
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <section className="rounded-xl border border-primary/30 bg-card p-5 space-y-4 shadow-sm">
          <p className="text-sm font-semibold text-foreground">إضافة إعلان جديد</p>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">العنوان *</label>
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              placeholder="عنوان الإعلان..."
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">المحتوى *</label>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
              placeholder="نص الإعلان..."
              value={form.body}
              onChange={e => setForm(f => ({ ...f, body: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">الجمهور</label>
              <select
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={form.audience}
                onChange={e => setForm(f => ({ ...f, audience: e.target.value as AnnouncementAudience }))}
              >
                <option value="ALL">الكل</option>
                <option value="STAFF">الموظفون فقط</option>
                <option value="MEMBERS">الأعضاء فقط</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">الأولوية</label>
              <select
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={form.priority}
                onChange={e => setForm(f => ({ ...f, priority: e.target.value as AnnouncementPriority }))}
              >
                <option value="NORMAL">عادي</option>
                <option value="HIGH">عاجل</option>
                <option value="LOW">منخفض</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">تاريخ الانتهاء</label>
              <input
                type="date"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={form.ends_at}
                onChange={e => setForm(f => ({ ...f, ends_at: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={addAnnouncement}
              disabled={createMutation.isPending}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {createMutation.isPending && (
                <span className="h-3.5 w-3.5 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />
              )}
              نشر الإعلان
            </button>
            <button onClick={() => setShowForm(false)} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted/50">
              إلغاء
            </button>
          </div>
        </section>
      )}

      {/* Active */}
      <div className="space-y-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span className="h-2 w-2 rounded-full bg-green-500" />
          نشطة ({active.length})
        </h2>
        {active.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <Megaphone size={32} className="mx-auto text-muted-foreground/40 mb-2" />
            <p className="text-sm text-muted-foreground">لا توجد إعلانات نشطة</p>
          </div>
        ) : (
          active.map(a => <AnnouncementCard key={a.id} ann={a} />)
        )}
      </div>

      {/* Inactive */}
      {inactive.length > 0 && (
        <div className="space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-muted-foreground/50" />
            موقوفة ({inactive.length})
          </h2>
          {inactive.map(a => <AnnouncementCard key={a.id} ann={a} />)}
        </div>
      )}
    </div>
    </FeatureGate>
  );
}
