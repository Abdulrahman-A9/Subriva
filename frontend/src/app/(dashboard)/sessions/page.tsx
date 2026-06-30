'use client';

import { useState } from 'react';
import { Calendar, Clock, MapPin, Users, UserCog, Check, X, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  MOCK_TRAINING_SESSIONS,
  MOCK_TRAINER_ASSIGNMENTS,
  MOCK_STAFF,
  MOCK_MEMBERS,
} from '@/lib/mock-data';
import type { TrainingSession, TrainerMemberAssignment, SessionStatus } from '@atlascore/shared';
import FeatureGate from '@/components/ui/feature-gate';

const STATUS_MAP: Record<SessionStatus, { label: string; className: string }> = {
  SCHEDULED: { label: 'مجدولة', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  COMPLETED: { label: 'مكتملة', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  CANCELLED: { label: 'ملغية',  className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
};

function formatDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('ar-SA', { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function SessionsManagePage() {
  const trainers = MOCK_STAFF.filter(s => s.role === 'TRAINER');
  const [selectedTrainer, setSelectedTrainer] = useState(trainers[0]?.id ?? '');
  const [tab, setTab] = useState<'sessions' | 'members'>('sessions');

  const [assignments, setAssignments] = useState<TrainerMemberAssignment[]>(MOCK_TRAINER_ASSIGNMENTS);
  const [sessions, setSessions] = useState<TrainingSession[]>(MOCK_TRAINING_SESSIONS);
  const [expanded, setExpanded] = useState<string | null>(null);

  // Assign member modal
  const [showAssign, setShowAssign] = useState(false);
  const [assignMemberId, setAssignMemberId] = useState('');
  const [assignNote, setAssignNote] = useState('');

  const trainerAssignments = assignments.filter(a => a.trainer === selectedTrainer);
  const assignedMemberIds = trainerAssignments.map(a => a.member);
  const trainerSessions = sessions.filter(s => s.trainer === selectedTrainer)
    .sort((a, b) => a.date.localeCompare(b.date));

  const trainerInfo = MOCK_STAFF.find(s => s.id === selectedTrainer);

  const unassignedMembers = MOCK_MEMBERS.filter(m =>
    !assignedMemberIds.includes(m.id) && m.status === 'ACTIVE'
  );

  const addAssignment = () => {
    if (!assignMemberId) { toast.error('اختر عضواً'); return; }
    const member = MOCK_MEMBERS.find(m => m.id === assignMemberId);
    if (!member) return;
    const newA: TrainerMemberAssignment = {
      id: `ta-${Date.now()}`,
      trainer: selectedTrainer,
      trainer_name: trainerInfo?.full_name ?? '',
      member: member.id,
      member_name: member.full_name,
      assigned_at: new Date().toISOString(),
      notes: assignNote || undefined,
    };
    setAssignments(prev => [...prev, newA]);
    toast.success(`تم تعيين ${member.full_name} للمدرب`);
    setShowAssign(false);
    setAssignMemberId('');
    setAssignNote('');
  };

  const removeAssignment = (assignmentId: string) => {
    setAssignments(prev => prev.filter(a => a.id !== assignmentId));
    toast.info('تم إلغاء التعيين');
  };

  const stats = {
    total: trainerSessions.length,
    scheduled: trainerSessions.filter(s => s.status === 'SCHEDULED').length,
    completed: trainerSessions.filter(s => s.status === 'COMPLETED').length,
  };

  return (
    <FeatureGate feature="sessions">
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">إدارة الجلسات التدريبية</h1>
        <p className="text-sm text-muted-foreground mt-0.5">متابعة جلسات المدربين وربطهم بالأعضاء</p>
      </div>

      {/* Trainer selector */}
      <section className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-semibold text-muted-foreground mb-3">اختر مدرباً</p>
        <div className="flex flex-wrap gap-2">
          {trainers.map(t => (
            <button
              key={t.id}
              onClick={() => setSelectedTrainer(t.id)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                selectedTrainer === t.id
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background text-foreground border-border hover:border-primary/40'
              }`}
            >
              <span className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">
                {t.full_name[0]}
              </span>
              {t.full_name}
              {t.status === 'INACTIVE' && <span className="text-xs opacity-60">(غير نشط)</span>}
            </button>
          ))}
        </div>
      </section>

      {trainerInfo && (
        <>
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-border bg-card p-4 text-center">
              <p className="text-xs text-muted-foreground">أعضاؤه</p>
              <p className="text-2xl font-bold text-foreground mt-1">{trainerAssignments.length}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4 text-center">
              <p className="text-xs text-muted-foreground">جلسات قادمة</p>
              <p className="text-2xl font-bold text-primary mt-1">{stats.scheduled}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4 text-center">
              <p className="text-xs text-muted-foreground">جلسات مكتملة</p>
              <p className="text-2xl font-bold text-green-600 mt-1">{stats.completed}</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 rounded-lg border border-border bg-muted/30 p-1 w-fit">
            {(['sessions', 'members'] as const).map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  tab === t ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {t === 'sessions' ? `الجلسات (${stats.total})` : `الأعضاء (${trainerAssignments.length})`}
              </button>
            ))}
          </div>

          {/* Sessions tab */}
          {tab === 'sessions' && (
            <div className="space-y-2">
              {trainerSessions.length === 0 ? (
                <div className="rounded-xl border border-border bg-card p-10 text-center">
                  <Calendar size={36} className="mx-auto text-muted-foreground/40 mb-2" />
                  <p className="text-sm text-muted-foreground">لا توجد جلسات لهذا المدرب</p>
                </div>
              ) : (
                trainerSessions.map(session => {
                  const isEx = expanded === session.id;
                  const membs = MOCK_MEMBERS.filter(m => session.member_ids.includes(m.id));
                  const status = STATUS_MAP[session.status];
                  return (
                    <div key={session.id} className="rounded-xl border border-border bg-card overflow-hidden">
                      <div
                        className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/20"
                        onClick={() => setExpanded(isEx ? null : session.id)}
                      >
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Calendar size={14} className="text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{session.title}</p>
                          <div className="flex flex-wrap gap-3 mt-0.5">
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar size={10} /> {formatDate(session.date)}
                            </span>
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock size={10} /> {session.start_time} – {session.end_time}
                            </span>
                            {session.location && (
                              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin size={10} /> {session.location}
                              </span>
                            )}
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Users size={10} /> {session.member_ids.length} أعضاء
                            </span>
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}>
                          {status.label}
                        </span>
                        {isEx ? <ChevronUp size={14} className="text-muted-foreground" /> : <ChevronDown size={14} className="text-muted-foreground" />}
                      </div>
                      {isEx && (
                        <div className="border-t border-border px-4 pb-3 pt-2 bg-muted/10 space-y-2">
                          {session.description && <p className="text-xs text-muted-foreground">{session.description}</p>}
                          <div className="flex flex-wrap gap-1.5">
                            {membs.map(m => (
                              <span key={m.id} className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs text-foreground">
                                {m.full_name}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Members tab */}
          {tab === 'members' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-foreground">
                  أعضاء مُعيَّنون لـ {trainerInfo.full_name}
                </p>
                {unassignedMembers.length > 0 && (
                  <button
                    onClick={() => setShowAssign(v => !v)}
                    className="flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    <Plus size={13} />
                    تعيين عضو
                  </button>
                )}
              </div>

              {/* Assign form */}
              {showAssign && (
                <div className="rounded-xl border border-primary/30 bg-card p-4 space-y-3">
                  <p className="text-xs font-semibold text-foreground">تعيين عضو جديد</p>
                  <select
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    value={assignMemberId}
                    onChange={e => setAssignMemberId(e.target.value)}
                  >
                    <option value="">اختر عضو...</option>
                    {unassignedMembers.map(m => (
                      <option key={m.id} value={m.id}>{m.full_name} — {m.member_number}</option>
                    ))}
                  </select>
                  <input
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    placeholder="ملاحظة (اختياري)"
                    value={assignNote}
                    onChange={e => setAssignNote(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <button onClick={addAssignment} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90">
                      تعيين
                    </button>
                    <button onClick={() => setShowAssign(false)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted/50">
                      إلغاء
                    </button>
                  </div>
                </div>
              )}

              {trainerAssignments.length === 0 ? (
                <div className="rounded-xl border border-border bg-card p-10 text-center">
                  <UserCog size={36} className="mx-auto text-muted-foreground/40 mb-2" />
                  <p className="text-sm text-muted-foreground">لا يوجد أعضاء مُعيَّنون لهذا المدرب</p>
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-card overflow-hidden divide-y divide-border">
                  {trainerAssignments.map(a => {
                    const member = MOCK_MEMBERS.find(m => m.id === a.member);
                    const memberSessions = sessions.filter(
                      s => s.trainer === selectedTrainer && s.member_ids.includes(a.member)
                    );
                    return (
                      <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                        <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary flex-shrink-0">
                          {a.member_name[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">{a.member_name}</p>
                          <div className="flex items-center gap-3 mt-0.5">
                            <span className="text-xs text-muted-foreground">
                              {member?.member_number}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {memberSessions.length} جلسة
                            </span>
                            {a.notes && <span className="text-xs text-muted-foreground italic truncate max-w-[140px]">{a.notes}</span>}
                          </div>
                        </div>
                        <span className={`text-xs rounded-full px-2 py-0.5 font-medium ${
                          member?.status === 'ACTIVE'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                            : 'bg-muted text-muted-foreground'
                        }`}>
                          {member?.status === 'ACTIVE' ? 'نشط' : member?.status === 'FROZEN' ? 'مجمّد' : 'منتهي'}
                        </span>
                        <button
                          onClick={() => removeAssignment(a.id)}
                          className="text-muted-foreground hover:text-destructive transition-colors p-1"
                          title="إلغاء التعيين"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>    </FeatureGate>  );
}
