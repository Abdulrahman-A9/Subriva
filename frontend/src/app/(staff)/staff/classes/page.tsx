'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays, Clock, Users, MapPin, Plus, X, Loader2,
  CheckCircle, XCircle, ChevronDown, ChevronUp, Tag,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import type { ClassSchedule, BookingStatus } from '@atlascore/shared';

// ─── Guest fallback schedules ──────────────────────────────────────────────────
const GUEST_SCHEDULES: ClassSchedule[] = [
  { id: 'cs1', gym_class: 'gc1', class_name: 'يوغا صباحية', class_color: '#6366f1', instructor_name: 'هيا السلمان', location: 'قاعة اليوغا', duration_minutes: 60, date: '2026-03-05', start_time: '08:00', end_time: '09:00', max_capacity: 15, booked_count: 9, available_spots: 6, status: 'SCHEDULED', created_at: '' },
  { id: 'cs2', gym_class: 'gc2', class_name: 'زومبا', class_color: '#f59e0b', instructor_name: 'ليلى الجهني', location: 'قاعة الكارديو', duration_minutes: 45, date: '2026-03-05', start_time: '19:00', end_time: '19:45', max_capacity: 20, booked_count: 17, available_spots: 3, status: 'SCHEDULED', created_at: '' },
  { id: 'cs3', gym_class: 'gc3', class_name: 'HIIT', class_color: '#ef4444', instructor_name: 'عمر الفيصل', location: 'قاعة الأثقال A', duration_minutes: 45, date: '2026-03-06', start_time: '07:00', end_time: '07:45', max_capacity: 12, booked_count: 12, available_spots: 0, status: 'SCHEDULED', created_at: '' },
  { id: 'cs4', gym_class: 'gc1', class_name: 'يوغا صباحية', class_color: '#6366f1', instructor_name: 'هيا السلمان', location: 'قاعة اليوغا', duration_minutes: 60, date: '2026-03-07', start_time: '08:00', end_time: '09:00', max_capacity: 15, booked_count: 6, available_spots: 9, status: 'SCHEDULED', created_at: '' },
  { id: 'cs5', gym_class: 'gc4', class_name: 'بيلاتيس', class_color: '#10b981', instructor_name: 'هيا السلمان', location: 'قاعة اليوغا', duration_minutes: 60, date: '2026-03-07', start_time: '10:00', end_time: '11:00', max_capacity: 10, booked_count: 7, available_spots: 3, status: 'SCHEDULED', created_at: '' },
  { id: 'cs6', gym_class: 'gc2', class_name: 'زومبا', class_color: '#f59e0b', instructor_name: 'ليلى الجهني', location: 'قاعة الكارديو', duration_minutes: 45, date: '2026-03-03', start_time: '19:00', end_time: '19:45', max_capacity: 20, booked_count: 18, available_spots: 0, status: 'COMPLETED', created_at: '' },
];

const STATUS_MAP = {
  SCHEDULED: { label: 'مجدولة', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  COMPLETED: { label: 'مكتملة', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  CANCELLED: { label: 'ملغية',  className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
};

function formatDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('ar-SA', { weekday: 'long', month: 'long', day: 'numeric' });
}

type NewScheduleForm = {
  gym_class: string;
  date: string;
  start_time: string;
  max_capacity: number;
  location: string;
  notes: string;
};
const EMPTY_FORM: NewScheduleForm = { gym_class: '', date: '', start_time: '', max_capacity: 15, location: '', notes: '' };

export default function StaffClassesPage() {
  const { isGuest } = useAuthStore();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<NewScheduleForm>(EMPTY_FORM);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [bookingModal, setBookingModal] = useState<ClassSchedule | null>(null);

  // ─── Data ─────────────────────────────────────────────────────────────────
  const { data: schedulesData, isLoading } = useQuery({
    queryKey: ['class-schedules'],
    queryFn: () => apiClient.gymClasses.schedules({ page_size: '50' }),
    staleTime: 30_000,
    enabled: !isGuest,
  });

  const { data: classesData } = useQuery({
    queryKey: ['gym-classes-list'],
    queryFn: () => apiClient.gymClasses.list(),
    staleTime: 60_000,
    enabled: !isGuest,
  });

  const schedules: ClassSchedule[] = isGuest ? GUEST_SCHEDULES : (schedulesData?.results ?? []);
  const gymClasses = isGuest ? [] : (classesData ?? []);

  // ─── Mutations ─────────────────────────────────────────────────────────────
  const createSchedule = useMutation({
    mutationFn: (data: Partial<ClassSchedule>) => apiClient.gymClasses.createSchedule(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['class-schedules'] });
      toast.success('تم إضافة الموعد');
      setShowForm(false);
      setForm(EMPTY_FORM);
    },
    onError: () => toast.error('فشل إضافة الموعد'),
  });

  const completeSchedule = useMutation({
    mutationFn: (id: string) => apiClient.gymClasses.completeSchedule(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['class-schedules'] }); toast.success('تم إكمال الدرس'); },
    onError: () => toast.error('فشل تحديث الحالة'),
  });

  const cancelSchedule = useMutation({
    mutationFn: (id: string) => apiClient.gymClasses.cancelSchedule(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['class-schedules'] }); toast.info('تم إلغاء الدرس'); },
    onError: () => toast.error('فشل إلغاء الدرس'),
  });

  const handleCreate = () => {
    if (!form.gym_class || !form.date || !form.start_time) {
      toast.error('يرجى تعبئة الحقول المطلوبة');
      return;
    }
    if (isGuest) { toast.info('وضع العرض'); return; }
    createSchedule.mutate(form as Partial<ClassSchedule>);
  };

  // ─── Group by date ─────────────────────────────────────────────────────────
  const grouped = schedules.reduce<Record<string, ClassSchedule[]>>((acc, s) => {
    if (!acc[s.date]) acc[s.date] = [];
    acc[s.date].push(s);
    return acc;
  }, {});
  const sortedDates = Object.keys(grouped).sort();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">الدروس الجماعية</h1>
          <p className="text-sm text-muted-foreground mt-0.5">إدارة مواعيد الدروس وحجوزات الأعضاء</p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus size={16} />
          موعد جديد
        </button>
      </div>

      {/* Add schedule form */}
      {showForm && (
        <section className="rounded-xl border border-primary/30 bg-card p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">إضافة موعد درس</h2>
            <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground"><X size={16} /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="col-span-full">
              <label className="text-xs font-medium text-muted-foreground block mb-1">الدرس *</label>
              {gymClasses.length > 0 ? (
                <select
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={form.gym_class}
                  onChange={e => setForm(f => ({ ...f, gym_class: e.target.value }))}
                >
                  <option value="">اختر درساً...</option>
                  {gymClasses.map(gc => (
                    <option key={gc.id} value={gc.id}>{gc.name}</option>
                  ))}
                </select>
              ) : (
                <input
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  placeholder="معرّف الدرس..."
                  value={form.gym_class}
                  onChange={e => setForm(f => ({ ...f, gym_class: e.target.value }))}
                />
              )}
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">التاريخ *</label>
              <input type="date" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">وقت البداية *</label>
              <input type="time" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">الموقع</label>
              <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" placeholder="قاعة اليوغا..." value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">الطاقة الاستيعابية</label>
              <input type="number" min={1} max={200} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" value={form.max_capacity} onChange={e => setForm(f => ({ ...f, max_capacity: parseInt(e.target.value) || 15 }))} />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button
              onClick={handleCreate}
              disabled={createSchedule.isPending}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              {createSchedule.isPending && <Loader2 size={14} className="animate-spin" />}
              إضافة الموعد
            </button>
            <button onClick={() => setShowForm(false)} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted/50 transition-colors">
              إلغاء
            </button>
          </div>
        </section>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={32} className="animate-spin text-primary/60" />
        </div>
      )}

      {/* Schedule list grouped by date */}
      {!isLoading && sortedDates.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <CalendarDays size={40} className="mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground text-sm">لا توجد مواعيد مجدولة</p>
        </div>
      )}

      {!isLoading && sortedDates.map(date => (
        <div key={date}>
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
            {formatDate(date)}
          </h3>
          <div className="space-y-2">
            {grouped[date].map(sched => {
              const isExp = expanded === sched.id;
              const status = STATUS_MAP[sched.status];
              const fillPct = sched.max_capacity > 0 ? (sched.booked_count / sched.max_capacity) * 100 : 0;
              const isFull = sched.available_spots === 0;
              return (
                <div key={sched.id} className="rounded-xl border border-border bg-card overflow-hidden">
                  <div
                    className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                    onClick={() => setExpanded(isExp ? null : sched.id)}
                  >
                    {/* Color dot */}
                    <div
                      className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: sched.class_color + '20' }}
                    >
                      <Tag size={16} style={{ color: sched.class_color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{sched.class_name}</p>
                      <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock size={11} />{sched.start_time}
                        </span>
                        {sched.location && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin size={11} />{sched.location}
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Users size={11} />
                          <span className={isFull ? 'text-red-500 font-medium' : ''}>
                            {sched.booked_count}/{sched.max_capacity}
                          </span>
                        </span>
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}>
                      {status.label}
                    </span>
                    {isExp ? <ChevronUp size={16} className="text-muted-foreground" /> : <ChevronDown size={16} className="text-muted-foreground" />}
                  </div>

                  {isExp && (
                    <div className="border-t border-border px-4 pb-4 pt-3 space-y-3 bg-muted/20">
                      {/* Capacity bar */}
                      <div>
                        <div className="flex justify-between text-xs text-muted-foreground mb-1">
                          <span>نسبة الحجز</span>
                          <span>{sched.booked_count} / {sched.max_capacity}</span>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${fillPct}%`,
                              backgroundColor: fillPct >= 100 ? '#ef4444' : fillPct >= 80 ? '#f59e0b' : '#22c55e',
                            }}
                          />
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        المدرب: <span className="font-medium text-foreground">{sched.instructor_name}</span>
                        {' · '}{sched.duration_minutes} دقيقة
                      </div>
                      {sched.status === 'SCHEDULED' && (
                        <div className="flex gap-2 pt-1">
                          <button
                            onClick={() => { if (isGuest) { toast.info('وضع العرض'); return; } completeSchedule.mutate(sched.id); }}
                            disabled={completeSchedule.isPending}
                            className="flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-60 transition-colors"
                          >
                            <CheckCircle size={12} />
                            تحديد كمكتمل
                          </button>
                          <button
                            onClick={() => { if (isGuest) { toast.info('وضع العرض'); return; } cancelSchedule.mutate(sched.id); }}
                            disabled={cancelSchedule.isPending}
                            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted/50 disabled:opacity-60 transition-colors"
                          >
                            <XCircle size={12} />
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
  );
}
