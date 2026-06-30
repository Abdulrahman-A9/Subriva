'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays, Clock, Users, ChevronLeft, ChevronRight,
  Plus, Search, Filter, Dumbbell, MapPin, Star,
  CheckCircle2, XCircle, Edit2, Trash2, MoreVertical,
  RotateCcw, CalendarCheck, List, LayoutGrid,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import FeatureGate from '@/components/ui/feature-gate';
import { cn } from '@/lib/utils';
import type { GymClass, ClassSchedule } from '@atlascore/shared';

// ── Constants ──────────────────────────────────────────────────────────────────

const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAYS_SHORT_AR = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const MONTHS_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  SCHEDULED: { label: 'مجدول',   cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  COMPLETED: { label: 'مكتمل',   cls: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' },
  CANCELLED: { label: 'ملغى',     cls: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
};

// ── Mock Data ──────────────────────────────────────────────────────────────────

function getWeekDates(referenceDate: Date): Date[] {
  const d = new Date(referenceDate);
  const day = d.getDay(); // 0 = Sunday
  d.setDate(d.getDate() - day);
  return Array.from({ length: 7 }, (_, i) => {
    const nd = new Date(d);
    nd.setDate(d.getDate() + i);
    return nd;
  });
}

const DATE_FMT = (d: Date) => d.toISOString().slice(0, 10);

const COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ef4444'];

const MOCK_CLASSES: GymClass[] = [
  { id: 'c1', name: 'يوغا الصباح',   instructor_display: 'سارة أحمد',  duration_minutes: 60, max_capacity: 15, color: '#6366f1', is_active: true, upcoming_count: 3, created_at: '' },
  { id: 'c2', name: 'HIIT',           instructor_display: 'محمد خالد',  duration_minutes: 45, max_capacity: 20, color: '#ec4899', is_active: true, upcoming_count: 5, created_at: '' },
  { id: 'c3', name: 'كروس فيت',       instructor_display: 'علي حسن',    duration_minutes: 60, max_capacity: 12, color: '#f59e0b', is_active: true, upcoming_count: 4, created_at: '' },
  { id: 'c4', name: 'سباحة',          instructor_display: 'نور محمد',   duration_minutes: 45, max_capacity: 8,  color: '#10b981', is_active: true, upcoming_count: 2, created_at: '' },
  { id: 'c5', name: 'بوكس',           instructor_display: 'ريم العمري', duration_minutes: 50, max_capacity: 10, color: '#3b82f6', is_active: true, upcoming_count: 2, created_at: '' },
  { id: 'c6', name: 'تمدد وتعافي',    instructor_display: 'سارة أحمد',  duration_minutes: 30, max_capacity: 20, color: '#8b5cf6', is_active: true, upcoming_count: 3, created_at: '' },
];

function buildMockSchedules(weekDates: Date[]): ClassSchedule[] {
  const slots: Array<{ gymClassIdx: number; dayIdx: number; time: string; bookedFraction: number; status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' }> = [
    { gymClassIdx: 0, dayIdx: 0, time: '07:00', bookedFraction: 0.8, status: 'SCHEDULED' },
    { gymClassIdx: 1, dayIdx: 0, time: '09:00', bookedFraction: 1.0, status: 'SCHEDULED' },
    { gymClassIdx: 2, dayIdx: 1, time: '07:30', bookedFraction: 0.6, status: 'SCHEDULED' },
    { gymClassIdx: 3, dayIdx: 1, time: '10:00', bookedFraction: 0.5, status: 'SCHEDULED' },
    { gymClassIdx: 4, dayIdx: 2, time: '18:00', bookedFraction: 0.9, status: 'SCHEDULED' },
    { gymClassIdx: 0, dayIdx: 3, time: '07:00', bookedFraction: 0.7, status: 'SCHEDULED' },
    { gymClassIdx: 1, dayIdx: 3, time: '19:00', bookedFraction: 0.5, status: 'SCHEDULED' },
    { gymClassIdx: 5, dayIdx: 4, time: '08:30', bookedFraction: 0.4, status: 'SCHEDULED' },
    { gymClassIdx: 2, dayIdx: 4, time: '17:00', bookedFraction: 0.75, status: 'SCHEDULED' },
    { gymClassIdx: 3, dayIdx: 5, time: '09:00', bookedFraction: 0.3, status: 'SCHEDULED' },
    { gymClassIdx: 1, dayIdx: 6, time: '10:00', bookedFraction: 0.6, status: 'SCHEDULED' },
    { gymClassIdx: 4, dayIdx: 6, time: '17:30', bookedFraction: 0.8, status: 'SCHEDULED' },
  ];

  return slots.map((s, i) => {
    const gc = MOCK_CLASSES[s.gymClassIdx];
    const date = weekDates[s.dayIdx];
    const [h, m] = s.time.split(':').map(Number);
    const endDate = new Date(date);
    endDate.setHours(h);
    endDate.setMinutes(m + gc.duration_minutes);
    const booked = Math.round(gc.max_capacity * s.bookedFraction);
    return {
      id: `sch-${i}`,
      gym_class: gc.id,
      class_name: gc.name,
      class_color: gc.color,
      instructor_name: gc.instructor_display,
      location: i % 3 === 0 ? 'قاعة A' : i % 3 === 1 ? 'قاعة B' : 'المسبح',
      duration_minutes: gc.duration_minutes,
      date: DATE_FMT(date),
      start_time: s.time,
      end_time: `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`,
      max_capacity: gc.max_capacity,
      booked_count: booked,
      available_spots: gc.max_capacity - booked,
      status: s.status,
      created_at: '',
    };
  });
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function OccupancyBar({ booked, max }: { booked: number; max: number }) {
  const pct = Math.min(100, Math.round((booked / max) * 100));
  const full = pct === 100;
  return (
    <div className="flex items-center gap-1.5 mt-1.5">
      <div className="flex-1 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all', full ? 'bg-red-500' : pct >= 75 ? 'bg-amber-500' : 'bg-emerald-500')}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={cn('text-[10px] font-medium', full ? 'text-red-500' : 'text-muted-foreground')}>
        {full ? 'مكتمل' : `${booked}/${max}`}
      </span>
    </div>
  );
}

function ScheduleCard({ schedule, onClick }: { schedule: ClassSchedule; onClick: () => void }) {
  const badge = STATUS_BADGE[schedule.status] ?? STATUS_BADGE.SCHEDULED;
  return (
    <button
      onClick={onClick}
      className="w-full text-right rounded-xl p-2.5 mb-1.5 border transition-all hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 cursor-pointer group"
      style={{
        borderColor: schedule.class_color + '50',
        backgroundColor: schedule.class_color + '12',
      }}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-xs leading-snug truncate" style={{ color: schedule.class_color }}>
            {schedule.class_name}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1">
            <Clock className="h-2.5 w-2.5 shrink-0" />
            {schedule.start_time} – {schedule.end_time}
          </p>
          {schedule.location && (
            <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
              <MapPin className="h-2.5 w-2.5 shrink-0" />
              {schedule.location}
            </p>
          )}
        </div>
        <span className={cn('text-[9px] px-1.5 py-0.5 rounded-full font-medium shrink-0', badge.cls)}>
          {badge.label}
        </span>
      </div>
      <OccupancyBar booked={schedule.booked_count} max={schedule.max_capacity} />
    </button>
  );
}

interface ScheduleDetailModalProps {
  schedule: ClassSchedule | null;
  onClose: () => void;
}

function ScheduleDetailModal({ schedule, onClose }: ScheduleDetailModalProps) {
  if (!schedule) return null;
  const badge = STATUS_BADGE[schedule.status] ?? STATUS_BADGE.SCHEDULED;
  const pct = Math.round((schedule.booked_count / schedule.max_capacity) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-2xl shadow-2xl w-full max-w-md border border-border overflow-hidden">
        {/* Color header */}
        <div className="h-2 w-full" style={{ backgroundColor: schedule.class_color }} />
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-foreground">{schedule.class_name}</h2>
              <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium mt-1 inline-block', badge.cls)}>
                {badge.label}
              </span>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-muted rounded-full transition-colors">
              <XCircle className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-5">
            {[
              { icon: Clock,    label: 'الوقت',      value: `${schedule.start_time} – ${schedule.end_time}` },
              { icon: CalendarCheck, label: 'التاريخ', value: schedule.date },
              { icon: Dumbbell, label: 'المدرب',     value: schedule.instructor_name },
              { icon: MapPin,   label: 'الموقع',     value: schedule.location ?? 'غير محدد' },
              { icon: Clock,    label: 'المدة',      value: `${schedule.duration_minutes} دقيقة` },
              { icon: Users,    label: 'السعة',      value: `${schedule.max_capacity} عضو` },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="bg-muted/40 rounded-xl p-3 flex items-center gap-2">
                <div className="p-2 rounded-lg" style={{ backgroundColor: schedule.class_color + '20' }}>
                  <Icon className="h-4 w-4" style={{ color: schedule.class_color }} />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">{label}</p>
                  <p className="text-sm font-semibold text-foreground">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Occupancy */}
          <div className="bg-muted/40 rounded-xl p-4 mb-5">
            <div className="flex justify-between text-sm text-muted-foreground mb-2">
              <span>الحجوزات</span>
              <span className="font-semibold text-foreground">{schedule.booked_count} / {schedule.max_capacity}</span>
            </div>
            <div className="h-3 rounded-full bg-muted overflow-hidden">
              <div
                className={cn('h-full rounded-full transition-all', pct === 100 ? 'bg-red-500' : pct >= 75 ? 'bg-amber-500' : 'bg-emerald-500')}
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              {schedule.available_spots > 0
                ? `${schedule.available_spots} مقعد متاح`
                : 'الدرس مكتمل — لا توجد أماكن'}
            </p>
          </div>

          <div className="flex gap-2">
            <button className="flex-1 py-2.5 rounded-xl text-sm font-medium border border-border hover:bg-muted transition-colors flex items-center justify-center gap-1.5">
              <Edit2 className="h-4 w-4" /> تعديل
            </button>
            <button
              className="py-2.5 px-4 rounded-xl text-sm font-medium border border-red-200 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors flex items-center justify-center gap-1.5"
            >
              <XCircle className="h-4 w-4" /> إلغاء
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── ScheduleCreateModal ────────────────────────────────────────────────────────

function ScheduleCreateModal({
  isOpen,
  onClose,
  classes,
}: {
  isOpen: boolean;
  onClose: () => void;
  classes: GymClass[];
}) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-2xl shadow-2xl w-full max-w-lg border border-border">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" />
            جدولة درس جديد
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-full">
            <XCircle className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">نوع الدرس</label>
            <select className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
              <option value="">اختر درساً...</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">التاريخ</label>
              <input type="date" className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">وقت البدء</label>
              <input type="time" className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">الموقع</label>
              <input type="text" placeholder="قاعة A" className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">الحد الأقصى</label>
              <input type="number" placeholder="20" min={1} className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">ملاحظات</label>
            <textarea rows={2} placeholder="ملاحظات اختيارية..." className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none" />
          </div>
        </div>
        <div className="flex gap-3 p-6 pt-0">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            جدولة الدرس
          </button>
          <button onClick={onClose} className="py-2.5 px-5 rounded-xl text-sm font-medium border border-border hover:bg-muted transition-colors">
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}

// ── List View ──────────────────────────────────────────────────────────────────

function ListView({ schedules, onSelect }: { schedules: ClassSchedule[]; onSelect: (s: ClassSchedule) => void }) {
  const sorted = [...schedules].sort((a, b) =>
    a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time),
  );
  if (sorted.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
        <CalendarDays className="h-14 w-14 opacity-20" />
        <p className="text-lg font-medium">لا توجد دروس هذا الأسبوع</p>
        <p className="text-sm">أضف دروساً جديدة باستخدام الزر أعلاه</p>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {sorted.map(s => {
        const badge = STATUS_BADGE[s.status] ?? STATUS_BADGE.SCHEDULED;
        const pct = Math.round((s.booked_count / s.max_capacity) * 100);
        return (
          <button
            key={s.id}
            onClick={() => onSelect(s)}
            className="w-full text-right bg-card border border-border rounded-2xl p-4 hover:shadow-md transition-all flex items-center gap-4"
          >
            <div className="w-1 self-stretch rounded-full shrink-0" style={{ backgroundColor: s.class_color }} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="font-semibold text-sm text-foreground">{s.class_name}</span>
                <span className={cn('text-[10px] px-2 py-0.5 rounded-full font-medium', badge.cls)}>{badge.label}</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                <span className="flex items-center gap-1"><CalendarCheck className="h-3 w-3" />{s.date}</span>
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{s.start_time} – {s.end_time}</span>
                <span className="flex items-center gap-1"><Dumbbell className="h-3 w-3" />{s.instructor_name}</span>
                {s.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{s.location}</span>}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-sm font-bold text-foreground">{s.booked_count}/{s.max_capacity}</div>
              <div className="w-20 h-1.5 rounded-full bg-muted overflow-hidden mt-1">
                <div
                  className={cn('h-full rounded-full', pct === 100 ? 'bg-red-500' : pct >= 75 ? 'bg-amber-500' : 'bg-emerald-500')}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ── Weekly Calendar ────────────────────────────────────────────────────────────

function WeeklyCalendar({
  weekDates,
  schedules,
  onSelect,
}: {
  weekDates: Date[];
  schedules: ClassSchedule[];
  onSelect: (s: ClassSchedule) => void;
}) {
  const today = DATE_FMT(new Date());

  const byDay = useMemo(() => {
    const map: Record<string, ClassSchedule[]> = {};
    weekDates.forEach(d => { map[DATE_FMT(d)] = []; });
    schedules.forEach(s => {
      if (map[s.date]) map[s.date].push(s);
    });
    Object.values(map).forEach(arr =>
      arr.sort((a, b) => a.start_time.localeCompare(b.start_time)),
    );
    return map;
  }, [weekDates, schedules]);

  return (
    <div className="grid grid-cols-7 gap-2 min-h-[500px]">
      {weekDates.map((date, i) => {
        const key = DATE_FMT(date);
        const isToday = key === today;
        const daySchedules = byDay[key] ?? [];
        return (
          <div key={key} className="flex flex-col">
            {/* Day header */}
            <div className={cn(
              'rounded-xl p-2 text-center mb-2 transition-colors',
              isToday
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted/50 text-foreground',
            )}>
              <p className="text-[11px] font-medium opacity-80">{DAYS_SHORT_AR[i]}</p>
              <p className={cn('text-lg font-bold leading-none mt-0.5', isToday ? '' : 'text-foreground')}>
                {date.getDate()}
              </p>
              <p className={cn('text-[10px] mt-0.5', isToday ? 'opacity-70' : 'text-muted-foreground')}>
                {MONTHS_AR[date.getMonth()]}
              </p>
              {daySchedules.length > 0 && (
                <div className="mt-1.5 flex justify-center gap-0.5">
                  {daySchedules.slice(0, 4).map((s, j) => (
                    <div key={j} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: isToday ? 'white' : s.class_color }} />
                  ))}
                  {daySchedules.length > 4 && <span className="text-[9px] opacity-60">+{daySchedules.length - 4}</span>}
                </div>
              )}
            </div>

            {/* Schedule cards */}
            <div className="flex-1">
              {daySchedules.length === 0 ? (
                <p className="text-center text-[11px] text-muted-foreground/40 mt-6">–</p>
              ) : (
                daySchedules.map(s => (
                  <ScheduleCard key={s.id} schedule={s} onClick={() => onSelect(s)} />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Classes List (sidebar) ─────────────────────────────────────────────────────

function ClassesSidebar({ classes }: { classes: GymClass[] }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">أنواع الدروس ({classes.length})</p>
      {classes.map(c => (
        <div key={c.id} className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-muted/60 transition-colors cursor-default group">
          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{c.name}</p>
            <p className="text-[10px] text-muted-foreground">{c.instructor_display}</p>
          </div>
          <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
            {c.duration_minutes}د
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Stats Row ──────────────────────────────────────────────────────────────────

function StatsRow({ schedules }: { schedules: ClassSchedule[] }) {
  const total = schedules.length;
  const totalBooked = schedules.reduce((s, c) => s + c.booked_count, 0);
  const totalCap = schedules.reduce((s, c) => s + c.max_capacity, 0);
  const full = schedules.filter(s => s.available_spots === 0).length;
  const upcoming = schedules.filter(s => s.status === 'SCHEDULED').length;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      {[
        { label: 'إجمالي الدروس', value: total, icon: CalendarDays, color: 'text-blue-500' },
        { label: 'الحجوزات الأسبوعية', value: totalBooked, icon: Users, color: 'text-green-500' },
        { label: 'دروس مكتملة الحجز', value: full, icon: CheckCircle2, color: 'text-red-500' },
        { label: 'نسبة الإشغال', value: totalCap > 0 ? `${Math.round((totalBooked / totalCap) * 100)}%` : '0%', icon: Star, color: 'text-amber-500' },
      ].map(({ label, value, icon: Icon, color }) => (
        <div key={label} className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3">
          <div className={cn('p-2.5 rounded-xl bg-muted', color)}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-foreground">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ClassesPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'week' | 'list'>('week');
  const [selectedSchedule, setSelectedSchedule] = useState<ClassSchedule | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');

  const weekDates = useMemo(() => getWeekDates(currentDate), [currentDate]);
  const weekStart = weekDates[0];
  const weekEnd = weekDates[6];

  const prevWeek = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - 7);
    setCurrentDate(d);
  };

  const nextWeek = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + 7);
    setCurrentDate(d);
  };

  const goToday = () => setCurrentDate(new Date());

  // Fetch classes list
  const { data: classesData } = useQuery({
    queryKey: ['gym-classes'],
    queryFn: () => apiClient.gymClasses.list(),
    staleTime: 5 * 60_000,
  });

  // Fetch schedules for the current week
  const { data: schedulesData, isLoading } = useQuery({
    queryKey: ['class-schedules', DATE_FMT(weekStart), DATE_FMT(weekEnd)],
    queryFn: () =>
      apiClient.gymClasses.schedules({
        date_after: DATE_FMT(weekStart),
        date_before: DATE_FMT(weekEnd),
        page_size: '100',
      }),
    staleTime: 2 * 60_000,
  });

  const classes: GymClass[] = Array.isArray(classesData)
    ? classesData
    : MOCK_CLASSES;

  const allSchedules: ClassSchedule[] = (() => {
    const raw = schedulesData;
    if (Array.isArray(raw) && raw.length > 0) return raw;
    if (raw && typeof raw === 'object' && 'results' in raw && Array.isArray((raw as { results: ClassSchedule[] }).results)) {
      return (raw as { results: ClassSchedule[] }).results.length > 0
        ? (raw as { results: ClassSchedule[] }).results
        : buildMockSchedules(weekDates);
    }
    return buildMockSchedules(weekDates);
  })();

  const filteredSchedules = search
    ? allSchedules.filter(s =>
        s.class_name.includes(search) ||
        s.instructor_name.includes(search) ||
        (s.location ?? '').includes(search),
      )
    : allSchedules;

  return (
    <FeatureGate feature="member_portal">
      <div className="p-6 min-h-screen bg-background" dir="rtl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <CalendarDays className="h-7 w-7 text-primary" />
              جدول الدروس
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              إدارة ومتابعة دروس النادي الأسبوعية
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            جدولة درس جديد
          </button>
        </div>

        {/* Stats */}
        <StatsRow schedules={filteredSchedules} />

        <div className="flex gap-6">
          {/* Main canvas */}
          <div className="flex-1 min-w-0">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-3 mb-5">
              {/* Navigation */}
              <div className="flex items-center gap-1.5 bg-card border border-border rounded-xl p-1">
                <button onClick={prevWeek} className="p-1.5 hover:bg-muted rounded-lg transition-colors">
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>
                <span className="text-sm font-medium text-foreground px-2 min-w-[160px] text-center">
                  {weekStart.getDate()} {MONTHS_AR[weekStart.getMonth()]} –{' '}
                  {weekEnd.getDate()} {MONTHS_AR[weekEnd.getMonth()]} {weekEnd.getFullYear()}
                </span>
                <button onClick={nextWeek} className="p-1.5 hover:bg-muted rounded-lg transition-colors">
                  <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>

              <button
                onClick={goToday}
                className="flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-xl hover:bg-muted transition-colors text-muted-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                اليوم
              </button>

              {/* Search */}
              <div className="relative flex-1 min-w-[160px]">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="بحث في الدروس..."
                  className="w-full pr-9 pl-3 py-2 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              {/* View toggle */}
              <div className="flex items-center bg-muted rounded-xl p-1 gap-0.5">
                <button
                  onClick={() => setView('week')}
                  className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all', view === 'week' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground')}
                >
                  <LayoutGrid className="h-4 w-4" /> أسبوعي
                </button>
                <button
                  onClick={() => setView('list')}
                  className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all', view === 'list' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground')}
                >
                  <List className="h-4 w-4" /> قائمة
                </button>
              </div>
            </div>

            {/* Calendar / List */}
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-primary border-t-transparent" />
              </div>
            ) : view === 'week' ? (
              <WeeklyCalendar
                weekDates={weekDates}
                schedules={filteredSchedules}
                onSelect={setSelectedSchedule}
              />
            ) : (
              <ListView schedules={filteredSchedules} onSelect={setSelectedSchedule} />
            )}
          </div>

          {/* Sidebar */}
          <div className="w-56 shrink-0 hidden lg:block">
            <div className="bg-card border border-border rounded-2xl p-4 sticky top-6">
              <ClassesSidebar classes={classes} />
            </div>
          </div>
        </div>

        {/* Modals */}
        <ScheduleDetailModal schedule={selectedSchedule} onClose={() => setSelectedSchedule(null)} />
        <ScheduleCreateModal isOpen={showCreate} onClose={() => setShowCreate(false)} classes={classes} />
      </div>
    </FeatureGate>
  );
}
