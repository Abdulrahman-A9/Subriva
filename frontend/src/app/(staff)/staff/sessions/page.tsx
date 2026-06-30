'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, MapPin, Users, Plus, X, Check, ChevronDown, ChevronUp, UserCheck, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import {
  MOCK_TRAINING_SESSIONS,
  MOCK_TRAINER_ASSIGNMENTS,
} from '@/lib/mock-data';
import type { TrainingSession, TrainerMemberAssignment, SessionStatus } from '@atlascore/shared';

const STATUS_MAP: Record<SessionStatus, { label: string; className: string }> = {
  SCHEDULED: { label: 'مجدولة',   className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  COMPLETED: { label: 'مكتملة',   className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  CANCELLED: { label: 'ملغية',    className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
};

function formatDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

type FormState = {
  title: string;
  description: string;
  date: string;
  start_time: string;
  end_time: string;
  location: string;
  member_ids: string[];
};

const EMPTY_FORM: FormState = { title: '', description: '', date: '', start_time: '', end_time: '', location: '', member_ids: [] };

export default function StaffSessionsPage() {
  const { isGuest, user } = useAuthStore();
  const qc = useQueryClient();

  // â”€â”€â”€ Data queries â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const { data: sessionsData, isLoading: loadingSessions } = useQuery({
    queryKey: ['training-sessions', user?.id],
    queryFn: () => apiClient.trainingSessions.list(user?.id ? { trainer: user.id } : {}),
    staleTime: 30_000,
    enabled: !isGuest,
  });

  const { data: assignmentsData, isLoading: loadingAssignments } = useQuery({
    queryKey: ['trainer-assignments', user?.id],
    queryFn: () => apiClient.trainingSessions.assignments(user?.id ? { trainer: user.id } : {}),
    staleTime: 60_000,
    enabled: !isGuest,
  });

  // â”€â”€â”€ Mutations â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const createMutation = useMutation({
    mutationFn: (data: Partial<TrainingSession> & { member_ids: string[] }) =>
      apiClient.trainingSessions.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['training-sessions'] });
      toast.success('تمت إضافة الجلسة');
      setShowForm(false);
      setForm(EMPTY_FORM);
    },
    onError: () => toast.error('فشل إضافة الجلسة'),
  });

  const completeMutation = useMutation({
    mutationFn: (id: string) => apiClient.trainingSessions.complete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['training-sessions'] });
      toast.success('تم تحديد الجلسة كمكتملة');
    },
    onError: () => toast.error('فشل تحديث الحالة'),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => apiClient.trainingSessions.cancel(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['training-sessions'] });
      toast.info('تم إلغاء الجلسة');
    },
    onError: () => toast.error('فشل إلغاء الجلسة'),
  });

  // â”€â”€â”€ Guest fallback data â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const GUEST_TRAINER = 'st1';
  const guestSessions = MOCK_TRAINING_SESSIONS.filter(s => s.trainer === GUEST_TRAINER);
  const guestAssignments = MOCK_TRAINER_ASSIGNMENTS.filter(a => a.trainer === GUEST_TRAINER);

  const sessions: TrainingSession[] = isGuest
    ? guestSessions
    : (sessionsData?.results ?? []);

  const assignments: TrainerMemberAssignment[] = isGuest
    ? guestAssignments
    : (assignmentsData ?? []);

  // â”€â”€â”€ Local UI state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [expanded, setExpanded] = useState<string | null>(null);

  const toggleMember = (id: string) =>
    setForm(f => ({
      ...f,
      member_ids: f.member_ids.includes(id)
        ? f.member_ids.filter(m => m !== id)
        : [...f.member_ids, id],
    }));

  const handleAdd = () => {
    if (!form.title.trim() || !form.date || !form.start_time || !form.end_time) {
      toast.error('يرجى تعبئة الحقول المطلوبة');
      return;
    }
    if (form.member_ids.length === 0) {
      toast.error('يرجى تحديد عضو واحد على الأقل');
      return;
    }
    if (isGuest) {
      toast.info('وضع العرض — لا يمكن الحفظ');
      return;
    }
    createMutation.mutate({
      title: form.title,
      description: form.description || undefined,
      date: form.date,
      start_time: form.start_time,
      end_time: form.end_time,
      location: form.location || undefined,
      member_ids: form.member_ids,
    });
  };

  const markComplete = (id: string) => {
    if (isGuest) { toast.info('وضع العرض'); return; }
    completeMutation.mutate(id);
  };

  const doCancel = (id: string) => {
    if (isGuest) { toast.info('وضع العرض'); return; }
    cancelMutation.mutate(id);
  };

  // â”€â”€â”€ Group sessions by date â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const grouped = sessions.reduce<Record<string, TrainingSession[]>>((acc, s) => {
    if (!acc[s.date]) acc[s.date] = [];
    acc[s.date].push(s);
    return acc;
  }, {});
  const sortedDates = Object.keys(grouped).sort();

  const isLoading = !isGuest && (loadingSessions || loadingAssignments);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">جلسات التدريب</h1>
          <p className="text-sm text-muted-foreground mt-0.5">إدارة جلساتك مع الأعضاء المشتركين معك</p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus size={16} />
          جلسة جديدة
        </button>
      </div>

      {/* My Members */}
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3">
          <UserCheck size={16} className="text-primary" />
          أعضائي ({isLoading ? '...' : assignments.length})
        </h2>
        <div className="flex flex-wrap gap-2">
          {assignments.map(a => (
            <span key={a.id} className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <span className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold">
                {a.member_name[0]}
              </span>
              {a.member_name}
            </span>
          ))}
          {!isLoading && assignments.length === 0 && (
            <p className="text-sm text-muted-foreground">لم يتم تعيين أعضاء بعد</p>
          )}
          {isLoading && <Loader2 size={16} className="animate-spin text-muted-foreground" />}
        </div>
      </section>

      {/* Add Session Form */}
      {showForm && (
        <section className="rounded-xl border border-primary/30 bg-card p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">إضافة جلسة جديدة</h2>
            <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground"><X size={16} /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="col-span-full">
              <label className="text-xs font-medium text-muted-foreground block mb-1">عنوان الجلسة *</label>
              <input
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                placeholder="مثال: تدريب صدر وترايسبس"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">التاريخ *</label>
              <input type="date" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">من *</label>
                <input type="time" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">إلى *</label>
                <input type="time" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">الموقع</label>
              <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" placeholder="قاعة الأثقال..." value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">ملاحظات</label>
              <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" placeholder="تفاصيل اختيارية..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-2">الأعضاء المشاركون *</label>
            <div className="flex flex-wrap gap-2">
              {assignments.map(a => (
                <button
                  key={a.member}
                  type="button"
                  onClick={() => toggleMember(a.member)}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    form.member_ids.includes(a.member)
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-muted-foreground border-border hover:border-primary/50'
                  }`}
                >
                  {form.member_ids.includes(a.member) && <Check size={11} />}
                  {a.member_name}
                </button>
              ))}
              {assignments.length === 0 && (
                <p className="text-xs text-muted-foreground">لا يوجد أعضاء مخصصون لك بعد</p>
              )}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={handleAdd}
              disabled={createMutation.isPending}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              {createMutation.isPending && <Loader2 size={14} className="animate-spin" />}
              إضافة الجلسة
            </button>
            <button onClick={() => setShowForm(false)} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted/50 transition-colors">
              إلغاء
            </button>
          </div>
        </section>
      )}

      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={32} className="animate-spin text-primary/60" />
        </div>
      )}

      {/* Sessions grouped by date */}
      {!isLoading && sortedDates.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Calendar size={40} className="mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground text-sm">لا توجد جلسات بعد</p>
        </div>
      )}

      {!isLoading && sortedDates.length > 0 && (
        <div className="space-y-4">
          {sortedDates.map(date => (
            <div key={date}>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                {formatDate(date)}
              </h3>
              <div className="space-y-2">
                {grouped[date].map(session => {
                  const isExpanded = expanded === session.id;
                  const status = STATUS_MAP[session.status];
                  return (
                    <div key={session.id} className="rounded-xl border border-border bg-card overflow-hidden">
                      <div
                        className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                        onClick={() => setExpanded(isExpanded ? null : session.id)}
                      >
                        <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Calendar size={16} className="text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{session.title}</p>
                          <div className="flex items-center gap-3 mt-0.5">
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock size={11} />
                              {session.start_time} – {session.end_time}
                            </span>
                            {session.location && (
                              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin size={11} />
                                {session.location}
                              </span>
                            )}
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Users size={11} />
                              {session.member_ids.length}
                            </span>
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}>
                          {status.label}
                        </span>
                        {isExpanded ? <ChevronUp size={16} className="text-muted-foreground" /> : <ChevronDown size={16} className="text-muted-foreground" />}
                      </div>

                      {isExpanded && (
                        <div className="border-t border-border px-4 pb-4 pt-3 space-y-3 bg-muted/20">
                          {session.description && (
                            <p className="text-xs text-muted-foreground">{session.description}</p>
                          )}
                          <div>
                            <p className="text-xs font-medium text-foreground mb-1.5">الأعضاء المشاركون:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {session.member_names.map((name, i) => (
                                <span key={i} className="rounded-full bg-background border border-border px-2.5 py-0.5 text-xs text-foreground">
                                  {name}
                                </span>
                              ))}
                            </div>
                          </div>
                          {session.status === 'SCHEDULED' && (
                            <div className="flex gap-2 pt-1">
                              <button
                                onClick={() => markComplete(session.id)}
                                disabled={completeMutation.isPending}
                                className="flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-60 transition-colors"
                              >
                                {completeMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                                تحديد كمكتملة
                              </button>
                              <button
                                onClick={() => doCancel(session.id)}
                                disabled={cancelMutation.isPending}
                                className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted/50 disabled:opacity-60 transition-colors"
                              >
                                <X size={12} />
                                إلغاء
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
