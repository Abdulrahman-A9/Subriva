'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Activity, Plus, X, Loader2, Search, ChevronDown, ChevronUp,
  Scale, Ruler, Heart,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { MOCK_MEMBERS } from '@/lib/mock-data';
import type { FitnessMeasurement, Member } from '@atlascore/shared';

// ─── Guest fallback measurements ───────────────────────────────────────────────
const GUEST_MEASUREMENTS: Record<string, FitnessMeasurement[]> = {
  m1: [
    { id: 'fm1', member: 'm1', member_name: 'محمد العتيبي', date: '2026-02-28', weight_kg: 85, height_cm: 178, body_fat_pct: 18, muscle_mass_kg: 52, bmi: 26.8, waist_cm: 88, chest_cm: 104, hips_cm: 98, arm_cm: 38, thigh_cm: 58, resting_hr_bpm: 68, created_at: '' },
    { id: 'fm2', member: 'm1', member_name: 'محمد العتيبي', date: '2026-02-01', weight_kg: 87.5, height_cm: 178, body_fat_pct: 20, muscle_mass_kg: 51, bmi: 27.6, waist_cm: 91, chest_cm: 103, hips_cm: 99, arm_cm: 37, thigh_cm: 57, resting_hr_bpm: 72, created_at: '' },
  ],
  m7: [
    { id: 'fm3', member: 'm7', member_name: 'خالد المطيري', date: '2026-03-01', weight_kg: 92, height_cm: 182, body_fat_pct: 15, muscle_mass_kg: 58, bmi: 27.8, waist_cm: 86, chest_cm: 112, hips_cm: 100, arm_cm: 42, thigh_cm: 62, resting_hr_bpm: 60, created_at: '' },
  ],
};

type MeasurementForm = {
  date: string;
  weight_kg: string;
  height_cm: string;
  body_fat_pct: string;
  muscle_mass_kg: string;
  waist_cm: string;
  chest_cm: string;
  hips_cm: string;
  arm_cm: string;
  thigh_cm: string;
  resting_hr_bpm: string;
  notes: string;
};

const EMPTY_FORM: MeasurementForm = {
  date: new Date().toISOString().slice(0, 10),
  weight_kg: '', height_cm: '', body_fat_pct: '', muscle_mass_kg: '',
  waist_cm: '', chest_cm: '', hips_cm: '', arm_cm: '', thigh_cm: '',
  resting_hr_bpm: '', notes: '',
};

function num(v: string) { const n = parseFloat(v); return isNaN(n) ? undefined : n; }

function MeasurementCard({ m, expanded, onToggle }: { m: FitnessMeasurement; expanded: boolean; onToggle: () => void }) {
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div
        className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={onToggle}
      >
        <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
          <Activity size={16} className="text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">
            {new Date(m.date + 'T00:00:00').toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
          <div className="flex items-center gap-3 mt-0.5 flex-wrap">
            {m.weight_kg && <span className="flex items-center gap-1 text-xs text-muted-foreground"><Scale size={11} />{m.weight_kg} كغ</span>}
            {m.bmi && <span className="text-xs text-muted-foreground">BMI: {m.bmi}</span>}
            {m.body_fat_pct && <span className="text-xs text-muted-foreground">دهون: {m.body_fat_pct}%</span>}
          </div>
        </div>
        {expanded ? <ChevronUp size={16} className="text-muted-foreground" /> : <ChevronDown size={16} className="text-muted-foreground" />}
      </div>
      {expanded && (
        <div className="border-t border-border px-4 pb-4 pt-3 bg-muted/20">
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'الوزن', value: m.weight_kg, unit: 'كغ' },
              { label: 'الطول', value: m.height_cm, unit: 'سم' },
              { label: 'BMI', value: m.bmi, unit: '' },
              { label: 'نسبة الدهون', value: m.body_fat_pct, unit: '%' },
              { label: 'الكتلة العضلية', value: m.muscle_mass_kg, unit: 'كغ' },
              { label: 'محيط الخصر', value: m.waist_cm, unit: 'سم' },
              { label: 'محيط الصدر', value: m.chest_cm, unit: 'سم' },
              { label: 'محيط الأرداف', value: m.hips_cm, unit: 'سم' },
              { label: 'محيط الذراع', value: m.arm_cm, unit: 'سم' },
              { label: 'محيط الفخذ', value: m.thigh_cm, unit: 'سم' },
              { label: 'معدل النبض', value: m.resting_hr_bpm, unit: 'نبضة/د' },
            ].filter(x => x.value != null).map(({ label, value, unit }) => (
              <div key={label} className="rounded-lg bg-background border border-border p-2.5 text-center">
                <p className="text-[10px] text-muted-foreground mb-0.5">{label}</p>
                <p className="text-sm font-bold text-foreground">{value} <span className="text-[10px] font-normal">{unit}</span></p>
              </div>
            ))}
          </div>
          {m.notes && <p className="mt-3 text-xs text-muted-foreground">{m.notes}</p>}
        </div>
      )}
    </div>
  );
}

export default function StaffFitnessPage() {
  const { isGuest } = useAuthStore();
  const qc = useQueryClient();
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<MeasurementForm>(EMPTY_FORM);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // ─── Members lookup ────────────────────────────────────────────────────────
  const { data: membersData } = useQuery({
    queryKey: ['staff-members-fitness-search', memberSearch],
    queryFn: () => apiClient.members.list({ search: memberSearch, page_size: '20' }),
    staleTime: 30_000,
    enabled: !isGuest && memberSearch.length >= 2,
  });

  const memberResults: Member[] = isGuest
    ? (MOCK_MEMBERS as unknown as Member[]).filter(m => m.full_name.includes(memberSearch))
    : (membersData?.results ?? []);

  // ─── Measurements for selected member ─────────────────────────────────────
  const { data: measurementsData, isLoading: loadingMeasurements } = useQuery({
    queryKey: ['fitness-measurements', selectedMember?.id],
    queryFn: () => apiClient.fitness.memberMeasurements(selectedMember!.id),
    staleTime: 30_000,
    enabled: !isGuest && !!selectedMember,
  });

  const measurements: FitnessMeasurement[] = isGuest && selectedMember
    ? (GUEST_MEASUREMENTS[selectedMember.id] ?? [])
    : (measurementsData?.results ?? []);

  // ─── Add measurement ───────────────────────────────────────────────────────
  const addMutation = useMutation({
    mutationFn: (data: Partial<FitnessMeasurement>) =>
      apiClient.fitness.addMeasurement(selectedMember!.id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fitness-measurements', selectedMember?.id] });
      toast.success('تم تسجيل القياسات');
      setShowForm(false);
      setForm(EMPTY_FORM);
    },
    onError: () => toast.error('فشل تسجيل القياسات'),
  });

  const handleAdd = () => {
    if (!form.date) { toast.error('يرجى تحديد التاريخ'); return; }
    if (!form.weight_kg && !form.height_cm) { toast.error('يرجى إدخال الوزن أو الطول على الأقل'); return; }
    if (isGuest) { toast.info('وضع العرض'); return; }
    addMutation.mutate({
      date: form.date,
      weight_kg: num(form.weight_kg),
      height_cm: num(form.height_cm),
      body_fat_pct: num(form.body_fat_pct),
      muscle_mass_kg: num(form.muscle_mass_kg),
      waist_cm: num(form.waist_cm),
      chest_cm: num(form.chest_cm),
      hips_cm: num(form.hips_cm),
      arm_cm: num(form.arm_cm),
      thigh_cm: num(form.thigh_cm),
      resting_hr_bpm: num(form.resting_hr_bpm),
      notes: form.notes || undefined,
    });
  };

  const f = (field: keyof MeasurementForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">القياسات الجسدية</h1>
        <p className="text-sm text-muted-foreground mt-0.5">تتبع قياسات اللياقة البدنية للأعضاء</p>
      </div>

      {/* Member search */}
      <section className="rounded-xl border border-border bg-card p-5 space-y-3">
        <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Search size={15} className="text-primary" />
          اختر عضو
        </h2>
        <div className="relative">
          <input
            dir="rtl"
            type="text"
            value={memberSearch}
            onChange={e => { setMemberSearch(e.target.value); setSelectedMember(null); }}
            placeholder="ابحث باسم العضو..."
            className="w-full rounded-xl border border-border bg-background pe-4 px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        {memberSearch.length >= 2 && memberResults.length > 0 && !selectedMember && (
          <div className="rounded-xl border border-border bg-card shadow-lg overflow-hidden">
            {memberResults.map(m => (
              <button
                key={m.id}
                onClick={() => { setSelectedMember(m); setMemberSearch(m.full_name); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted/50 transition-colors text-right"
              >
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                  {m.first_name[0]}
                </div>
                <div>
                  <p className="font-medium text-foreground">{m.full_name}</p>
                  <p className="text-xs text-muted-foreground">{m.member_number}</p>
                </div>
              </button>
            ))}
          </div>
        )}
        {selectedMember && (
          <div className="flex items-center justify-between rounded-xl bg-primary/5 border border-primary/20 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                {selectedMember.first_name[0]}
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{selectedMember.full_name}</p>
                <p className="text-xs text-muted-foreground">{selectedMember.member_number}</p>
              </div>
            </div>
            <button
              className="text-xs text-primary hover:underline"
              onClick={() => { setSelectedMember(null); setMemberSearch(''); }}
            >
              تغيير
            </button>
          </div>
        )}
      </section>

      {selectedMember && (
        <>
          {/* Add measurement action */}
          <div className="flex justify-end">
            <button
              onClick={() => setShowForm(v => !v)}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Plus size={16} />
              تسجيل قياسات جديدة
            </button>
          </div>

          {/* Add measurement form */}
          {showForm && (
            <section className="rounded-xl border border-primary/30 bg-card p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">قياسات {selectedMember.full_name}</h2>
                <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground"><X size={16} /></button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="col-span-full sm:col-span-1">
                  <label className="text-xs font-medium text-muted-foreground block mb-1">التاريخ *</label>
                  <input type="date" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" value={form.date} onChange={f('date')} />
                </div>
                {[
                  { key: 'weight_kg', label: 'الوزن (كغ)' },
                  { key: 'height_cm', label: 'الطول (سم)' },
                  { key: 'body_fat_pct', label: 'نسبة الدهون (%)' },
                  { key: 'muscle_mass_kg', label: 'الكتلة العضلية (كغ)' },
                  { key: 'waist_cm', label: 'محيط الخصر (سم)' },
                  { key: 'chest_cm', label: 'محيط الصدر (سم)' },
                  { key: 'hips_cm', label: 'محيط الأرداف (سم)' },
                  { key: 'arm_cm', label: 'محيط الذراع (سم)' },
                  { key: 'thigh_cm', label: 'محيط الفخذ (سم)' },
                  { key: 'resting_hr_bpm', label: 'معدل النبض (نبضة/د)' },
                ].map(({ key, label }) => (
                  <div key={key}>
                    <label className="text-xs font-medium text-muted-foreground block mb-1">{label}</label>
                    <input
                      type="number"
                      step="0.1"
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                      value={form[key as keyof MeasurementForm]}
                      onChange={f(key as keyof MeasurementForm)}
                    />
                  </div>
                ))}
                <div className="col-span-full">
                  <label className="text-xs font-medium text-muted-foreground block mb-1">ملاحظات</label>
                  <input
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    value={form.notes}
                    onChange={f('notes')}
                    placeholder="ملاحظات اختيارية..."
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleAdd}
                  disabled={addMutation.isPending}
                  className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
                >
                  {addMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                  حفظ القياسات
                </button>
                <button onClick={() => setShowForm(false)} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted/50 transition-colors">إلغاء</button>
              </div>
            </section>
          )}

          {/* Measurements history */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Heart size={15} className="text-primary" />
              سجل القياسات ({measurements.length})
            </h2>
            {loadingMeasurements && !isGuest ? (
              <div className="flex justify-center py-8"><Loader2 size={24} className="animate-spin text-primary/60" /></div>
            ) : measurements.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-10 text-center">
                <Ruler size={32} className="mx-auto text-muted-foreground/40 mb-2" />
                <p className="text-sm text-muted-foreground">لا توجد قياسات مسجلة</p>
              </div>
            ) : (
              <div className="space-y-2">
                {measurements.map(m => (
                  <MeasurementCard
                    key={m.id}
                    m={m}
                    expanded={expandedId === m.id}
                    onToggle={() => setExpandedId(expandedId === m.id ? null : m.id)}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
