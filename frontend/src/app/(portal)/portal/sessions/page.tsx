'use client';

import { Calendar, Clock, MapPin, User, CheckCircle2, XCircle, Hourglass } from 'lucide-react';
import { MOCK_TRAINING_SESSIONS, MOCK_TRAINER_ASSIGNMENTS, MOCK_STAFF } from '@/lib/mock-data';
import type { SessionStatus } from '@atlascore/shared';

// Demo: العضو الحالي في portal = م1 (محمد العتيبي)
const CURRENT_MEMBER_ID = 'm1';

const STATUS_MAP: Record<SessionStatus, { label: string; icon: React.ReactNode; className: string }> = {
  SCHEDULED: { label: 'قادمة',   icon: <Hourglass size={13} />,    className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  COMPLETED: { label: 'مكتملة',  icon: <CheckCircle2 size={13} />, className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  CANCELLED: { label: 'ملغية',   icon: <XCircle size={13} />,      className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
};

function formatDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

export default function PortalSessionsPage() {
  // جلسات خاصة بهذا العضو
  const mySessions = MOCK_TRAINING_SESSIONS
    .filter(s => s.member_ids.includes(CURRENT_MEMBER_ID))
    .sort((a, b) => a.date.localeCompare(b.date));

  // مدربي هذا العضو
  const myTrainerAssignments = MOCK_TRAINER_ASSIGNMENTS.filter(a => a.member === CURRENT_MEMBER_ID);
  const myTrainers = myTrainerAssignments.map(a => MOCK_STAFF.find(s => s.id === a.trainer)).filter(Boolean);

  // إحصاءات
  const upcoming  = mySessions.filter(s => s.status === 'SCHEDULED').length;
  const completed = mySessions.filter(s => s.status === 'COMPLETED').length;

  // Group by date
  const grouped = mySessions.reduce<Record<string, typeof mySessions>>((acc, s) => {
    if (!acc[s.date]) acc[s.date] = [];
    acc[s.date].push(s);
    return acc;
  }, {});
  const sortedDates = Object.keys(grouped).sort();

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">جلسات التدريب</h1>
        <p className="text-sm text-muted-foreground mt-0.5">جلساتك المجدولة مع مدربك</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">جلسات قادمة</p>
          <p className="text-2xl font-bold text-primary mt-1">{upcoming}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">جلسات مكتملة</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{completed}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 col-span-2 sm:col-span-1">
          <p className="text-xs text-muted-foreground">إجمالي جلساتي</p>
          <p className="text-2xl font-bold text-foreground mt-1">{mySessions.length}</p>
        </div>
      </div>

      {/* My Trainers */}
      {myTrainers.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3">
            <User size={16} className="text-primary" />
            مدربي
          </h2>
          <div className="flex flex-wrap gap-3">
            {myTrainers.map(trainer => trainer && (
              <div key={trainer.id} className="flex items-center gap-3 rounded-lg border border-border bg-background px-3 py-2.5 min-w-0">
                <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary flex-shrink-0">
                  {trainer.full_name[0]}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{trainer.full_name}</p>
                  {trainer.speciality && (
                    <p className="text-xs text-muted-foreground">{trainer.speciality}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
          {myTrainers.map(t => t && (
            myTrainerAssignments.filter(a => a.trainer === t.id).map(a => a.notes && (
              <p key={a.id} className="mt-2 text-xs text-muted-foreground bg-muted/40 rounded-lg px-3 py-2">
                💬 {a.notes}
              </p>
            ))
          ))}
        </section>
      )}

      {/* Sessions list */}
      {sortedDates.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Calendar size={40} className="mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground text-sm">لا توجد جلسات مجدولة لك حالياً</p>
          <p className="text-xs text-muted-foreground mt-1">تواصل مع مدربك لجدولة جلساتك</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedDates.map(date => (
            <div key={date}>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                {formatDate(date)}
              </h3>
              <div className="space-y-2">
                {grouped[date].map(session => {
                  const status = STATUS_MAP[session.status];
                  return (
                    <div key={session.id} className={`rounded-xl border bg-card p-4 flex items-start gap-3 ${
                      session.status === 'SCHEDULED' ? 'border-primary/30 bg-primary/5' : 'border-border'
                    }`}>
                      <div className={`h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        session.status === 'SCHEDULED' ? 'bg-primary/10' : 'bg-muted/50'
                      }`}>
                        <Calendar size={18} className={session.status === 'SCHEDULED' ? 'text-primary' : 'text-muted-foreground'} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-foreground">{session.title}</p>
                          <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${status.className}`}>
                            {status.icon}
                            {status.label}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 mt-1">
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
                            <User size={11} />
                            {session.trainer_name}
                          </span>
                        </div>
                        {session.description && (
                          <p className="mt-1.5 text-xs text-muted-foreground">{session.description}</p>
                        )}
                      </div>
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
