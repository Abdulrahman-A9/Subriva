'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layout, Type, BarChart2, DollarSign, Zap, Mail, Search,
  Save, RotateCcw, Plus, Trash2, GripVertical, Eye, CheckCircle2,
  Star, AlertTriangle, Edit3, X, ChevronUp, ChevronDown, Globe,
} from 'lucide-react';
import { showToast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import {
  usePlatformContent,
  type PlanItem,
  type FeatureItem,
  type StatItem,
} from '@/stores/platform-content.store';

// ── Shared UI ──────────────────────────────────────────────────────────────────

function TabBtn({ id, active, icon: Icon, label, onClick }: { id: string; active: boolean; icon: React.ElementType; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap',
        active ? 'bg-amber-500 text-white shadow-md shadow-amber-500/30' : 'text-muted-foreground hover:bg-muted',
      )}
    >
      <Icon size={15} />
      {label}
    </button>
  );
}

function Card({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-muted/20">
        <h3 className="font-semibold text-sm text-foreground">{title}</h3>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function InputRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[1fr_2fr] gap-4 items-start py-3 border-b border-border/50 last:border-0">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <div>{children}</div>
    </div>
  );
}

function Input({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <input
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className={cn(
        'w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition-all',
        className,
      )}
    />
  );
}

function Textarea({ value, onChange, rows = 2, placeholder }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return (
    <textarea
      value={value}
      onChange={e => onChange(e.target.value)}
      rows={rows}
      placeholder={placeholder}
      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition-all resize-none"
    />
  );
}

// ── Hero Tab ───────────────────────────────────────────────────────────────────

function HeroTab() {
  const { content, updateHero } = usePlatformContent();
  const h = content.hero;

  const save = () => showToast('تم حفظ قسم الـ Hero');

  return (
    <div className="space-y-4">
      <Card title="نص الـ Hero الرئيسي">
        <InputRow label="الشعار الصغير" description="النص فوق اسم المنصة">
          <Input value={h.tagline} onChange={v => updateHero({ tagline: v })} placeholder="أدِر ناديك بذكاء وكفاءة" />
        </InputRow>
        <InputRow label="اسم المنصة" description="يظهر ضخماً في المنتصف">
          <Input value={h.brandName} onChange={v => updateHero({ brandName: v })} placeholder="SUBRIVE" />
        </InputRow>
        <InputRow label="وصف المنصة" description="السطر تحت الاسم">
          <Textarea value={h.description} onChange={v => updateHero({ description: v })} placeholder="إدارة الأعضاء · الحضور · الفواتير" />
        </InputRow>
      </Card>

      <Card title="أزرار الـ CTA">
        <InputRow label="الزر الرئيسي" description="الزر البنفسجي الكبير">
          <Input value={h.ctaPrimary} onChange={v => updateHero({ ctaPrimary: v })} placeholder="ابدأ تجربتك المجانية" />
        </InputRow>
        <InputRow label="الزر الثانوي" description="الزر الشفاف بجانبه">
          <Input value={h.ctaSecondary} onChange={v => updateHero({ ctaSecondary: v })} placeholder="شاهد العرض التجريبي" />
        </InputRow>
      </Card>

      <Card title="إثبات اجتماعي">
        <InputRow label="نص التقييم" description="يظهر أسفل الأزرار">
          <Input value={h.proofRating} onChange={v => updateHero({ proofRating: v })} placeholder="٤.٩/٥ من ٢٤ نادٍ" />
        </InputRow>
        <InputRow label="عدد الأندية" description="يستخدم في الإحصائيات">
          <Input value={h.proofClubs} onChange={v => updateHero({ proofClubs: v })} placeholder="٢٤" />
        </InputRow>
      </Card>

      <div className="flex justify-end">
        <motion.button
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          onClick={save}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-white font-semibold text-sm shadow-lg shadow-amber-500/30"
        >
          <Save size={15} /> حفظ الـ Hero
        </motion.button>
      </div>
    </div>
  );
}

// ── Stats Tab ──────────────────────────────────────────────────────────────────

function StatsTab() {
  const { content, updateStats } = usePlatformContent();
  const [items, setItems] = useState<StatItem[]>(content.stats);

  const update = (id: string, field: keyof StatItem, val: string) => {
    setItems(prev => prev.map(s => s.id === id ? { ...s, [field]: val } : s));
  };

  const add = () => setItems(prev => [...prev, { id: `s${Date.now()}`, number: '٠', label: 'إحصائية جديدة' }]);

  const remove = (id: string) => setItems(prev => prev.filter(s => s.id !== id));

  const save = () => { updateStats(items); showToast('تم حفظ الإحصائيات'); };

  return (
    <div className="space-y-4">
      <Card title="شريط الإحصائيات" action={
        <button onClick={add} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 font-medium transition-colors">
          <Plus size={13} /> إضافة
        </button>
      }>
        <div className="space-y-3">
          {items.map((stat, i) => (
            <motion.div key={stat.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
              className="flex items-center gap-3 p-3 rounded-xl border border-border bg-muted/20">
              <GripVertical size={16} className="text-muted-foreground/50 shrink-0" />
              <div className="flex-1 grid grid-cols-2 gap-2">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">الرقم/القيمة</p>
                  <Input value={stat.number} onChange={v => update(stat.id, 'number', v)} placeholder="٢٤+" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">التسمية</p>
                  <Input value={stat.label} onChange={v => update(stat.id, 'label', v)} placeholder="نادي نشط" />
                </div>
              </div>
              <button onClick={() => remove(stat.id)} className="shrink-0 p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors">
                <Trash2 size={14} />
              </button>
            </motion.div>
          ))}
        </div>
      </Card>

      <div className="flex justify-end">
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={save}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-white font-semibold text-sm shadow-lg shadow-amber-500/30">
          <Save size={15} /> حفظ الإحصائيات
        </motion.button>
      </div>
    </div>
  );
}

// ── Features Tab ───────────────────────────────────────────────────────────────

const COLOR_OPTIONS = [
  'from-violet-500 to-purple-600',
  'from-cyan-500 to-blue-600',
  'from-emerald-500 to-teal-600',
  'from-orange-500 to-red-500',
  'from-pink-500 to-rose-600',
  'from-yellow-500 to-amber-600',
  'from-indigo-500 to-blue-600',
  'from-violet-500 to-pink-600',
];

function FeaturesTab() {
  const { content, updateFeatures } = usePlatformContent();
  const [items, setItems] = useState<FeatureItem[]>(content.features);
  const [expanded, setExpanded] = useState<string | null>(null);

  const update = (id: string, field: keyof FeatureItem, val: string) => {
    setItems(prev => prev.map(f => f.id === id ? { ...f, [field]: val } : f));
  };

  const add = () => {
    const newF: FeatureItem = { id: `f${Date.now()}`, icon: 'Zap', color: COLOR_OPTIONS[0], title: 'ميزة جديدة', desc: 'وصف الميزة...' };
    setItems(prev => [...prev, newF]);
    setExpanded(newF.id);
  };

  const remove = (id: string) => { setItems(prev => prev.filter(f => f.id !== id)); if (expanded === id) setExpanded(null); };

  const move = (id: string, dir: 'up' | 'down') => {
    setItems(prev => {
      const idx = prev.findIndex(f => f.id === id);
      if (dir === 'up' && idx === 0) return prev;
      if (dir === 'down' && idx === prev.length - 1) return prev;
      const arr = [...prev];
      const target = dir === 'up' ? idx - 1 : idx + 1;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return arr;
    });
  };

  const save = () => { updateFeatures(items); showToast('تم حفظ المميزات'); };

  return (
    <div className="space-y-4">
      <Card title={`قسم المميزات (${items.length} بطاقة)`} action={
        <button onClick={add} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 font-medium transition-colors">
          <Plus size={13} /> إضافة ميزة
        </button>
      }>
        <div className="space-y-2">
          {items.map((f, i) => (
            <div key={f.id} className="rounded-xl border border-border overflow-hidden">
              <div className={cn('flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-muted/30 transition-colors')}
                onClick={() => setExpanded(expanded === f.id ? null : f.id)}>
                <div className={`h-7 w-7 rounded-lg bg-gradient-to-br ${f.color} shrink-0`} />
                <span className="flex-1 text-sm font-medium text-foreground">{f.title}</span>
                <div className="flex items-center gap-1">
                  <button onClick={e => { e.stopPropagation(); move(f.id, 'up'); }} className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"><ChevronUp size={13} /></button>
                  <button onClick={e => { e.stopPropagation(); move(f.id, 'down'); }} className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"><ChevronDown size={13} /></button>
                  <button onClick={e => { e.stopPropagation(); remove(f.id); }} className="p-1 rounded hover:bg-red-500/10 text-red-500 transition-colors"><Trash2 size={13} /></button>
                </div>
              </div>
              <AnimatePresence>
                {expanded === f.id && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }} className="overflow-hidden border-t border-border">
                    <div className="p-4 space-y-3 bg-muted/5">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">العنوان</p>
                          <Input value={f.title} onChange={v => update(f.id, 'title', v)} />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">اسم الأيقونة (Lucide)</p>
                          <Input value={f.icon} onChange={v => update(f.id, 'icon', v)} placeholder="Users" />
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">الوصف</p>
                        <Textarea value={f.desc} onChange={v => update(f.id, 'desc', v)} rows={2} />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-2">لون البطاقة</p>
                        <div className="flex flex-wrap gap-2">
                          {COLOR_OPTIONS.map(c => (
                            <button key={c} onClick={() => update(f.id, 'color', c)}
                              className={cn('h-6 w-6 rounded-lg bg-gradient-to-br transition-all', c, f.color === c ? 'ring-2 ring-amber-500 ring-offset-1 ring-offset-background scale-110' : 'opacity-60 hover:opacity-100')} />
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </Card>
      <div className="flex justify-end">
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={save}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-white font-semibold text-sm shadow-lg shadow-amber-500/30">
          <Save size={15} /> حفظ المميزات
        </motion.button>
      </div>
    </div>
  );
}

// ── Plans Tab ──────────────────────────────────────────────────────────────────

function PlansTab() {
  const { content, updatePlans } = usePlatformContent();
  const [plans, setPlans] = useState<PlanItem[]>(content.plans);
  const [editFeat, setEditFeat] = useState<{ planId: string; idx: number; val: string } | null>(null);

  const updatePlanField = (id: string, field: keyof PlanItem, val: unknown) => {
    setPlans(prev => prev.map(p => p.id === id ? { ...p, [field]: val } : p));
  };

  const addFeature = (planId: string) => {
    setPlans(prev => prev.map(p => p.id === planId ? { ...p, features: [...p.features, 'ميزة جديدة'] } : p));
  };

  const updateFeature = (planId: string, idx: number, val: string) => {
    setPlans(prev => prev.map(p => p.id === planId ? { ...p, features: p.features.map((f, i) => i === idx ? val : f) } : p));
  };

  const removeFeature = (planId: string, idx: number) => {
    setPlans(prev => prev.map(p => p.id === planId ? { ...p, features: p.features.filter((_, i) => i !== idx) } : p));
  };

  const addPlan = () => {
    setPlans(prev => [...prev, { id: `p${Date.now()}`, name: 'باقة جديدة', price: '٠', desc: 'وصف الباقة', highlighted: false, badge: '', features: ['ميزة 1'] }]);
  };

  const removePlan = (id: string) => setPlans(prev => prev.filter(p => p.id !== id));

  const save = () => { updatePlans(plans); showToast('تم حفظ الباقات'); };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">تحكم كامل في باقات الأسعار المعروضة للزوار</p>
        <button onClick={addPlan} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 font-medium transition-colors">
          <Plus size={13} /> إضافة باقة
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {plans.map((plan) => (
          <div key={plan.id} className={cn('rounded-2xl border bg-card overflow-hidden', plan.highlighted ? 'border-amber-500/50' : 'border-border')}>
            <div className={cn('px-4 py-3 border-b border-border flex items-center justify-between', plan.highlighted ? 'bg-amber-500/5' : 'bg-muted/20')}>
              <div className="flex items-center gap-2">
                {plan.highlighted && <Star size={13} fill="currentColor" className="text-amber-500" />}
                <span className="text-sm font-semibold text-foreground">{plan.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => updatePlanField(plan.id, 'highlighted', !plan.highlighted)}
                  className={cn('text-xs px-2 py-0.5 rounded-full transition-colors', plan.highlighted ? 'bg-amber-500 text-white' : 'bg-muted text-muted-foreground hover:bg-amber-500/20 hover:text-amber-600')}
                >
                  {plan.highlighted ? 'مميزة ★' : 'تمييز'}
                </button>
                {plans.length > 1 && (
                  <button onClick={() => removePlan(plan.id)} className="p-1 rounded hover:bg-red-500/10 text-red-500 transition-colors"><X size={13} /></button>
                )}
              </div>
            </div>

            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">الاسم</p>
                  <Input value={plan.name} onChange={v => updatePlanField(plan.id, 'name', v)} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">السعر / شهر</p>
                  <Input value={plan.price} onChange={v => updatePlanField(plan.id, 'price', v)} placeholder="٣٩٩" />
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">الوصف</p>
                <Input value={plan.desc} onChange={v => updatePlanField(plan.id, 'desc', v)} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">شارة (اختياري)</p>
                <Input value={plan.badge} onChange={v => updatePlanField(plan.id, 'badge', v)} placeholder="⭐ الأفضل" />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground">المميزات</p>
                  <button onClick={() => addFeature(plan.id)} className="text-xs text-amber-600 hover:text-amber-500 flex items-center gap-1">
                    <Plus size={12} /> إضافة
                  </button>
                </div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {plan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-amber-500 shrink-0" />
                      {editFeat?.planId === plan.id && editFeat.idx === idx ? (
                        <input
                          autoFocus
                          value={editFeat.val}
                          onChange={e => setEditFeat({ ...editFeat, val: e.target.value })}
                          onBlur={() => { updateFeature(plan.id, idx, editFeat.val); setEditFeat(null); }}
                          onKeyDown={e => { if (e.key === 'Enter') { updateFeature(plan.id, idx, editFeat.val); setEditFeat(null); } }}
                          className="flex-1 text-xs bg-background border border-amber-500/50 rounded px-2 py-0.5 focus:outline-none"
                        />
                      ) : (
                        <span
                          onClick={() => setEditFeat({ planId: plan.id, idx, val: feat })}
                          className="flex-1 text-xs text-foreground/80 cursor-pointer hover:text-foreground hover:bg-muted/50 rounded px-1 py-0.5 transition-colors"
                        >
                          {feat}
                        </span>
                      )}
                      <button onClick={() => removeFeature(plan.id, idx)} className="shrink-0 text-red-400 hover:text-red-500"><X size={11} /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={save}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-white font-semibold text-sm shadow-lg shadow-amber-500/30">
          <Save size={15} /> حفظ الباقات
        </motion.button>
      </div>
    </div>
  );
}

// ── Contact & SEO Tab ──────────────────────────────────────────────────────────

function ContactSeoTab() {
  const { content, updateContact, updateSeo } = usePlatformContent();

  const save = () => showToast('تم الحفظ — التغييرات سارية على الصفحة الرئيسية');

  return (
    <div className="space-y-4">
      <Card title="معلومات التواصل">
        <InputRow label="البريد الإلكتروني">
          <Input value={content.contact.email}    onChange={v => updateContact({ email: v })}     placeholder="support@subrive.sa" />
        </InputRow>
        <InputRow label="رقم الهاتف">
          <Input value={content.contact.phone}    onChange={v => updateContact({ phone: v })}     placeholder="+966 5X XXX XXXX" />
        </InputRow>
        <InputRow label="رقم واتساب" description="بدون + أو مسافات">
          <Input value={content.contact.whatsapp} onChange={v => updateContact({ whatsapp: v })} placeholder="966500000000" />
        </InputRow>
        <InputRow label="العنوان">
          <Input value={content.contact.address}  onChange={v => updateContact({ address: v })}   placeholder="الرياض، المملكة العربية السعودية" />
        </InputRow>
      </Card>

      <Card title="إعدادات SEO">
        <InputRow label="عنوان الصفحة" description="يظهر في تبويب المتصفح">
          <Input value={content.seo.title}       onChange={v => updateSeo({ title: v })} />
        </InputRow>
        <InputRow label="الوصف" description="وصف محركات البحث">
          <Textarea value={content.seo.description} onChange={v => updateSeo({ description: v })} rows={2} />
        </InputRow>
        <InputRow label="الكلمات المفتاحية" description="مفصولة بفاصلة">
          <Textarea value={content.seo.keywords} onChange={v => updateSeo({ keywords: v })} rows={2} />
        </InputRow>
      </Card>

      <div className="flex justify-end">
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={save}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-white font-semibold text-sm shadow-lg shadow-amber-500/30">
          <Save size={15} /> حفظ التواصل والـ SEO
        </motion.button>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'hero',     label: 'Hero & CTA',     icon: Type },
  { id: 'stats',    label: 'الإحصائيات',     icon: BarChart2 },
  { id: 'features', label: 'المميزات',        icon: Zap },
  { id: 'plans',    label: 'الباقات',         icon: DollarSign },
  { id: 'contact',  label: 'تواصل & SEO',    icon: Globe },
];

export default function LandingEditorPage() {
  const [tab, setTab] = useState('hero');
  const { resetToDefault } = usePlatformContent();

  const handleReset = () => {
    if (confirm('سيتم إعادة جميع محتوى الصفحة الرئيسية للإعدادات الافتراضية. متأكد؟')) {
      resetToDefault();
      showToast('تم إعادة التعيين للافتراضي');
    }
  };

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Layout size={20} className="text-amber-500" />
            محرر الصفحة التسويقية
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">تحكم كامل بمحتوى الصفحة الرئيسية — التغييرات مباشرة</p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/" target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <Eye size={14} /> معاينة
          </a>
          <button onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-500/30 bg-red-500/5 text-sm text-red-500 hover:bg-red-500/10 transition-colors">
            <RotateCcw size={14} /> إعادة تعيين
          </button>
        </div>
      </div>

      {/* Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
        <AlertTriangle size={15} className="text-amber-500 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-700 dark:text-amber-400">
          التغييرات تُحفظ محلياً في المتصفح عبر localStorage. في بيئة الإنتاج تُرسل للـ Backend API.
        </p>
      </div>

      {/* Tab nav */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map(t => (
          <TabBtn key={t.id} id={t.id} active={tab === t.id} icon={t.icon} label={t.label} onClick={() => setTab(t.id)} />
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          {tab === 'hero'     && <HeroTab />}
          {tab === 'stats'    && <StatsTab />}
          {tab === 'features' && <FeaturesTab />}
          {tab === 'plans'    && <PlansTab />}
          {tab === 'contact'  && <ContactSeoTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
