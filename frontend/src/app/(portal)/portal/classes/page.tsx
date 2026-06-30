'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays, Clock, Users, MapPin, CheckCircle2, XCircle,
  Loader2, Dumbbell, Star, Lock,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { usePlanStore } from '@/stores/plan.store';
import Link from 'next/link';
import type { ClassSchedule, ClassBooking } from '@atlascore/shared';

// ─── Mock data (guest / demo fallback) ────────────────────────────────────────
const GUEST_SCHEDULES: ClassSchedule[] = [
  { id: 'cs1', gym_class: 'gc1', class_name: 'يوغا صباحية', class_color: '#6366f1', instructor_name: 'هيا السلمان', location: 'قاعة اليوغا', duration_minutes: 60, date: '2026-03-05', start_time: '08:00', end_time: '09:00', max_capacity: 15, booked_count: 9, available_spots: 6, status: 'SCHEDULED', created_at: '' },
  { id: 'cs2', gym_class: 'gc2', class_name: 'زومبا', class_color: '#f59e0b', instructor_name: 'ليلى الجهني', location: 'قاعة الكارديو', duration_minutes: 45, date: '2026-03-05', start_time: '19:00', end_time: '19:45', max_capacity: 20, booked_count: 17, available_spots: 3, status: 'SCHEDULED', created_at: '' },
  { id: 'cs3', gym_class: 'gc3', class_name: 'HIIT', class_color: '#ef4444', instructor_name: 'عمر الفيصل', location: 'قاعة الأثقال A', duration_minutes: 45, date: '2026-03-06', start_time: '07:00', end_time: '07:45', max_capacity: 12, booked_count: 12, available_spots: 0, status: 'SCHEDULED', created_at: '' },
  { id: 'cs4', gym_class: 'gc1', class_name: 'يوغا صباحية', class_color: '#6366f1', instructor_name: 'هيا السلمان', location: 'قاعة اليوغا', duration_minutes: 60, date: '2026-03-07', start_time: '08:00', end_time: '09:00', max_capacity: 15, booked_count: 6, available_spots: 9, status: 'SCHEDULED', created_at: '' },
  { id: 'cs5', gym_class: 'gc4', class_name: 'بيلاتيس', class_color: '#10b981', instructor_name: 'هيا السلمان', location: 'قاعة اليوغا', duration_minutes: 60, date: '2026-03-07', start_time: '10:00', end_time: '11:00', max_capacity: 10, booked_count: 7, available_spots: 3, status: 'SCHEDULED', created_at: '' },
  { id: 'cs6', gym_class: 'gc2', class_name: 'زومبا', class_color: '#f59e0b', instructor_name: 'ليلى الجهني', location: 'قاعة الكارديو', duration_minutes: 45, date: '2026-03-08', start_time: '19:00', end_time: '19:45', max_capacity: 20, booked_count: 5, available_spots: 15, status: 'SCHEDULED', created_at: '' },
  { id: 'cs7', gym_class: 'gc5', class_name: 'كروس فيت', class_color: '#8b5cf6', instructor_name: 'عمر الفيصل', location: 'قاعة الأثقال B', duration_minutes: 60, date: '2026-03-08', start_time: '18:00', end_time: '19:00', max_capacity: 10, booked_count: 4, available_spots: 6, status: 'SCHEDULED', created_at: '' },
];

const GUEST_BOOKINGS: string[] = ['cs1', 'cs4']; // demo: already booked

function formatDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('ar-SA', { weekday: 'long', month: 'long', day: 'numeric' });
}

function CapacityBar({ booked, max }: { booked: number; max: number }) {
  const pct = max > 0 ? Math.round((booked / max) * 100) : 0;
  const color = pct >= 100 ? 'bg-destructive' : pct >= 80 ? 'bg-warning' : 'bg-emerald-500';
  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
        <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      <span className="text-xs text-muted-foreground whitespace-nowrap">{booked}/{max}</span>
    </div>
  );
}

// ─── Upgrade locked state ─────────────────────────────────────────────────────
function LockedState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
      <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center">
        <Lock size={28} className="text-muted-foreground" />
      </div>
      <div>
        <h2 className="text-lg font-semibold text-foreground">حجز الدروس الجماعية</h2>
        <p className="text-sm text-muted-foreground mt-1 max-w-xs mx-auto">
          هذه الخدمة متاحة لأعضاء النادي الذين يشتركون في باقة <strong>احترافي</strong> أو أعلى.
        </p>
      </div>
      <Link
        href="/portal"
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
      >
        <Star size={14} />
        الترقية الآن
      </Link>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function PortalClassesPage() {
  const { isGuest } = useAuthStore();
  const hasFeature = usePlanStore(s => s.hasFeature);
  const qc = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'booked'>('all');

  // Feature gate — member_portal required (pro+)
  if (!isGuest && !hasFeature('member_portal')) {
    return <LockedState />;
  }

  return <ClassesContent
    isGuest={isGuest}
    qc={qc}
    filter={filter}
    setFilter={setFilter}
  />;
}

function ClassesContent({
  isGuest,
  qc,
  filter,
  setFilter,
}: {
  isGuest: boolean;
  qc: ReturnType<typeof useQueryClient>;
  filter: 'all' | 'booked';
  setFilter: (f: 'all' | 'booked') => void;
}) {
  // Live schedules
  const { data: schedulesData, isLoading } = useQuery({
    queryKey: ['portal-class-schedules'],
    queryFn: () =>
      isGuest
        ? Promise.resolve({ results: GUEST_SCHEDULES })
        : apiClient.gymClasses.schedules({ status: 'SCHEDULED', page_size: '50' }),
    refetchInterval: 30_000,
  });

  // My bookings
  const { data: bookingsData } = useQuery({
    queryKey: ['portal-my-bookings'],
    queryFn: () =>
      isGuest
        ? Promise.resolve({ results: GUEST_BOOKINGS.map(id => ({ id: `bk-${id}`, schedule: id, status: 'CONFIRMED' } as unknown as ClassBooking)) })
        : apiClient.gymClasses.myBookings({ page_size: '100' }),
  });

  const schedules: ClassSchedule[] = schedulesData?.results ?? [];
  const myBookingScheduleIds = new Set((bookingsData?.results ?? []).map((b) => b.schedule));
  const myBookings = (bookingsData?.results ?? [])
    .reduce<Record<string, string>>((acc, b) => { acc[b.schedule] = b.id; return acc; }, {});

  // Book mutation
  const bookMutation = useMutation({
    mutationFn: (scheduleId: string) =>
      isGuest
        ? Promise.resolve({} as ClassBooking)
        : apiClient.gymClasses.createBooking({ schedule: scheduleId }),
    onSuccess: (_, scheduleId) => {
      toast.success('تم الحجز بنجاح!');
      qc.invalidateQueries({ queryKey: ['portal-my-bookings'] });
      qc.invalidateQueries({ queryKey: ['portal-class-schedules'] });
      if (isGuest) GUEST_BOOKINGS.push(scheduleId);
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? 'حدث خطأ أثناء الحجز');
    },
  });

  // Cancel mutation
  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) =>
      isGuest
        ? Promise.resolve({} as ClassBooking)
        : apiClient.gymClasses.updateBooking(bookingId, { status: 'CANCELLED' }),
    onSuccess: (_, bookingId) => {
      toast.success('تم إلغاء الحجز');
      qc.invalidateQueries({ queryKey: ['portal-my-bookings'] });
      qc.invalidateQueries({ queryKey: ['portal-class-schedules'] });
      if (isGuest) {
        const idx = GUEST_BOOKINGS.findIndex(id => `bk-${id}` === bookingId);
        if (idx !== -1) GUEST_BOOKINGS.splice(idx, 1);
      }
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? 'حدث خطأ');
    },
  });

  // Filter and group by date
  const displayed = filter === 'booked'
    ? schedules.filter(s => myBookingScheduleIds.has(s.id))
    : schedules.filter(s => s.status === 'SCHEDULED');

  const grouped = displayed.reduce<Record<string, ClassSchedule[]>>((acc, s) => {
    if (!acc[s.date]) acc[s.date] = [];
    acc[s.date].push(s);
    return acc;
  }, {});
  const sortedDates = Object.keys(grouped).sort();

  const upcomingBooked = schedules.filter(s => myBookingScheduleIds.has(s.id) && s.status === 'SCHEDULED').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">الدروس الجماعية</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          حجز مقعدك في الدروس المتاحة
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">حجوزاتي القادمة</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{upcomingBooked}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">الدروس المتاحة</p>
          <p className="text-2xl font-bold text-primary mt-1">
            {schedules.filter(s => s.status === 'SCHEDULED' && s.available_spots > 0).length}
          </p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 rounded-xl border border-border bg-card p-1 w-fit">
        {(['all', 'booked'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'px-4 py-1.5 rounded-lg text-sm font-medium transition-colors',
              filter === f
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {f === 'all' ? 'كل الدروس' : 'حجوزاتي'}
          </button>
        ))}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex justify-center py-12">
          <div className="h-7 w-7 rounded-full border-4 border-emerald-600 border-t-transparent animate-spin" />
        </div>
      )}

      {/* Empty state */}
      {!isLoading && sortedDates.length === 0 && (
        <div className="rounded-xl border border-dashed border-border p-16 text-center">
          <CalendarDays size={40} className="mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground">
            {filter === 'booked' ? 'لم تحجز أي درس بعد' : 'لا توجد دروس متاحة حالياً'}
          </p>
        </div>
      )}

      {/* Schedule grouped by date */}
      {sortedDates.map(date => (
        <div key={date} className="space-y-2">
          {/* Date header */}
          <div className="flex items-center gap-2">
            <CalendarDays size={14} className="text-emerald-600 shrink-0" />
            <span className="text-sm font-semibold text-foreground">{formatDate(date)}</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Class cards */}
          <div className="grid gap-3">
            {grouped[date].map(schedule => {
              const isBooked = myBookingScheduleIds.has(schedule.id);
              const isFull = schedule.available_spots === 0;
              const bookingId = myBookings[schedule.id];
              const isMutating = bookMutation.isPending || cancelMutation.isPending;

              return (
                <div
                  key={schedule.id}
                  className={cn(
                    'rounded-xl border bg-card p-4 transition-all',
                    isBooked ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-border',
                  )}
                >
                  <div className="flex items-start gap-3">
                    {/* Color dot */}
                    <div
                      className="mt-0.5 h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: (schedule.class_color ?? '#6366f1') + '22' }}
                    >
                      <Dumbbell
                        size={18}
                        style={{ color: schedule.class_color ?? '#6366f1' }}
                      />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-foreground text-sm">{schedule.class_name}</h3>
                          <p className="text-xs text-muted-foreground mt-0.5">{schedule.instructor_name}</p>
                        </div>
                        {isBooked && (
                          <span className="shrink-0 flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-600 text-xs font-medium px-2 py-0.5">
                            <CheckCircle2 size={11} />
                            محجوز
                          </span>
                        )}
                        {!isBooked && isFull && (
                          <span className="shrink-0 rounded-full bg-destructive/10 text-destructive text-xs font-medium px-2 py-0.5">
                            مكتمل
                          </span>
                        )}
                      </div>

                      {/* Meta row */}
                      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock size={11} />
                          {schedule.start_time} — {schedule.end_time}
                          <span className="text-muted-foreground/60">({schedule.duration_minutes} د)</span>
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin size={11} />
                          {schedule.location}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Users size={11} />
                          {schedule.available_spots} مقعد متاح
                        </span>
                      </div>

                      {/* Capacity bar */}
                      <div className="mt-2">
                        <CapacityBar booked={schedule.booked_count} max={schedule.max_capacity} />
                      </div>
                    </div>
                  </div>

                  {/* Action */}
                  <div className="mt-3 flex justify-end">
                    {isBooked ? (
                      <button
                        onClick={() => cancelMutation.mutate(bookingId)}
                        disabled={isMutating}
                        className="flex items-center gap-1.5 rounded-lg border border-destructive/40 text-destructive px-3 py-1.5 text-xs font-medium hover:bg-destructive/10 disabled:opacity-50 transition-colors"
                      >
                        {cancelMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : <XCircle size={12} />}
                        إلغاء الحجز
                      </button>
                    ) : (
                      <button
                        onClick={() => bookMutation.mutate(schedule.id)}
                        disabled={isFull || isMutating}
                        className={cn(
                          'flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors',
                          isFull
                            ? 'bg-muted text-muted-foreground cursor-not-allowed'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50',
                        )}
                      >
                        {bookMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                        {isFull ? 'الدرس مكتمل' : 'احجز مقعدك'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
