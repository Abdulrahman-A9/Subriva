'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Newspaper, Megaphone, Plus, Trash2, Edit3, X, Save,
  Image, Video, Type, LayoutTemplate,
  ChevronUp, ChevronDown, GripVertical, Upload, Film, Building2,
  Eye, EyeOff, Star, HelpCircle, MessageSquare,
} from 'lucide-react';
import { showToast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import {
  usePlatformContent,
  type NewsItem,
  type AnnouncementItem,
  type MediaContentType,
  type PartnerItem,
  type TestimonialItem,
  type FAQItem,
} from '@/stores/platform-content.store';

// ── File Uploader ──────────────────────────────────────────────────────────────

function ImageUploader({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleFile(file: File) {
    if (!file.type.startsWith('image/')) {
      showToast('الملف المختار ليس صورة', 'error');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast('الصورة كبيرة جداً (الحد 4MB)', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = e => onChange(e.target?.result as string);
    reader.readAsDataURL(file);
  }

  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground mb-2 block">الصورة</label>
      {value ? (
        <div className="relative rounded-xl overflow-hidden border border-border group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="preview" className="w-full h-40 object-cover" />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
            <button
              onClick={() => inputRef.current?.click()}
              className="flex items-center gap-1.5 text-xs font-medium bg-white text-black px-3 py-1.5 rounded-lg"
            >
              <Upload size={13} /> تغيير
            </button>
            <button
              onClick={() => onChange('')}
              className="flex items-center gap-1.5 text-xs font-medium bg-red-500 text-white px-3 py-1.5 rounded-lg"
            >
              <Trash2 size={13} /> حذف
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'flex flex-col items-center justify-center gap-2 h-32 rounded-xl border-2 border-dashed cursor-pointer transition-all',
            dragging ? 'border-violet-500 bg-violet-500/10' : 'border-border hover:border-violet-400 hover:bg-muted/40',
          )}
        >
          <Image size={24} className="text-muted-foreground" />
          <p className="text-xs font-medium text-muted-foreground">اضغط لاختيار صورة أو اسحبها هنا</p>
          <p className="text-[10px] text-muted-foreground/60">PNG، JPG، WEBP — حتى 4MB</p>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
      />
    </div>
  );
}

function VideoUploader({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);

  function handleFile(file: File) {
    if (!file.type.startsWith('video/')) {
      showToast('الملف المختار ليس فيديو', 'error');
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      showToast('الفيديو كبير جداً (الحد 30MB)', 'error');
      return;
    }
    setLoading(true);
    const reader = new FileReader();
    reader.onload = e => { onChange(e.target?.result as string); setLoading(false); };
    reader.readAsDataURL(file);
  }

  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground mb-2 block">الفيديو</label>
      {value ? (
        <div className="relative rounded-xl overflow-hidden border border-border group">
          <video src={value} className="w-full h-40 object-cover" controls />
          <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => inputRef.current?.click()}
              className="flex items-center gap-1.5 text-xs font-medium bg-white text-black px-3 py-1.5 rounded-lg shadow"
            >
              <Upload size={13} /> تغيير
            </button>
            <button
              onClick={() => onChange('')}
              className="flex items-center gap-1.5 text-xs font-medium bg-red-500 text-white px-3 py-1.5 rounded-lg shadow"
            >
              <Trash2 size={13} /> حذف
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'flex flex-col items-center justify-center gap-2 h-32 rounded-xl border-2 border-dashed cursor-pointer transition-all',
            loading ? 'border-violet-500 bg-violet-500/10' : dragging ? 'border-violet-500 bg-violet-500/10' : 'border-border hover:border-violet-400 hover:bg-muted/40',
          )}
        >
          {loading ? (
            <>
              <Film size={24} className="text-violet-500 animate-pulse" />
              <p className="text-xs font-medium text-violet-500">جاري تحميل الفيديو...</p>
            </>
          ) : (
            <>
              <Video size={24} className="text-muted-foreground" />
              <p className="text-xs font-medium text-muted-foreground">اضغط لاختيار فيديو أو اسحبه هنا</p>
              <p className="text-[10px] text-muted-foreground/60">MP4، MOV، WEBM — حتى 30MB</p>
            </>
          )}
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
      />
    </div>
  );
}

// ── Shared UI ──────────────────────────────────────────────────────────────────

function TabBtn({ active, icon: Icon, label, onClick }: { active: boolean; icon: React.ElementType; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all',
        active ? 'bg-violet-600 text-white shadow-md shadow-violet-500/30' : 'text-muted-foreground hover:bg-muted',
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

function Input({ label, value, onChange, placeholder, textarea }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; textarea?: boolean }) {
  const base = 'w-full rounded-xl border border-border bg-background text-foreground text-sm px-3 py-2.5 outline-none focus:ring-2 focus:ring-violet-500/40 placeholder:text-muted-foreground transition-all';
  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground mb-1 block">{label}</label>
      {textarea ? (
        <textarea rows={3} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={cn(base, 'resize-none')} />
      ) : (
        <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={base} />
      )}
    </div>
  );
}

function ColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const colors = [
    'from-violet-500 to-indigo-600',
    'from-cyan-500 to-blue-600',
    'from-emerald-500 to-teal-600',
    'from-orange-500 to-red-500',
    'from-pink-500 to-rose-600',
    'from-yellow-500 to-amber-600',
  ];
  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground mb-2 block">اللون</label>
      <div className="flex gap-2 flex-wrap">
        {colors.map(c => (
          <button
            key={c}
            onClick={() => onChange(c)}
            className={cn(
              'h-7 w-12 rounded-lg bg-gradient-to-r transition-all',
              c,
              value === c ? 'ring-2 ring-offset-2 ring-violet-500 scale-110' : 'hover:scale-105',
            )}
          />
        ))}
      </div>
    </div>
  );
}

type ContentTypeOption = { type: MediaContentType; icon: React.ElementType; label: string };
const TYPE_OPTIONS: ContentTypeOption[] = [
  { type: 'text',       icon: Type,           label: 'نص فقط' },
  { type: 'image',      icon: Image,          label: 'صورة فقط' },
  { type: 'image-text', icon: LayoutTemplate, label: 'صورة + نص' },
  { type: 'video',      icon: Video,          label: 'فيديو فقط' },
  { type: 'video-text', icon: LayoutTemplate, label: 'فيديو + نص' },
];

function TypeSelector({ value, onChange }: { value: MediaContentType; onChange: (t: MediaContentType) => void }) {
  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground mb-2 block">نوع المحتوى</label>
      <div className="flex flex-wrap gap-2">
        {TYPE_OPTIONS.map(opt => (
          <button
            key={opt.type}
            onClick={() => onChange(opt.type)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
              value === opt.type
                ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                : 'border-border text-muted-foreground hover:bg-muted',
            )}
          >
            <opt.icon size={13} />
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── News Editor ──────────────────────────────────────────────────────────────

type NewsForm = Omit<NewsItem, 'id'>;
const EMPTY_NEWS: NewsForm = { type: 'text', title: '', body: '', imageUrl: '', videoUrl: '', date: '', badge: '', color: 'from-violet-500 to-indigo-600' };

function NewsEditor() {
  const { content, updateNews } = usePlatformContent();
  const [items, setItems] = useState<NewsItem[]>(content.news);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<NewsForm>(EMPTY_NEWS);
  const [dirty, setDirty] = useState(false);

  // Sync when store changes (e.g. after hydration from localStorage)
  useEffect(() => { setItems(content.news); }, [content.news]);

  function patch(f: Partial<NewsForm>) { setForm(p => ({ ...p, ...f })); setDirty(true); }

  function openNew() { setEditing('__new__'); setForm(EMPTY_NEWS); setDirty(false); }

  function openEdit(item: NewsItem) {
    setEditing(item.id);
    setForm({ type: item.type, title: item.title, body: item.body, imageUrl: item.imageUrl, videoUrl: item.videoUrl, date: item.date, badge: item.badge, color: item.color });
    setDirty(false);
  }

  function save() {
    let next: NewsItem[];
    if (editing === '__new__') {
      next = [...items, { ...form, id: `n${Date.now()}` }];
    } else {
      next = items.map(i => i.id === editing ? { ...i, ...form } : i);
    }
    setItems(next);
    updateNews(next);
    setEditing(null);
    setDirty(false);
    showToast('تم تحديث الأخبار بنجاح ✓', 'success');
  }

  function remove(id: string) {
    const next = items.filter(i => i.id !== id);
    setItems(next);
    updateNews(next);
    showToast('تم حذف الخبر ✓', 'success');
  }

  function toggle(id: string) {
    const next = items.map(i => i.id === id ? { ...i, enabled: i.enabled === false ? true : false } : i);
    setItems(next);
    updateNews(next);
  }

  function move(idx: number, dir: -1 | 1) {
    const next = [...items];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setItems(next);
    updateNews(next);
  }

  const needsText = form.type !== 'image' && form.type !== 'video';

  return (
    <div className="space-y-5">
      <Card
        title={`الأخبار (${items.length})`}
        action={
          <button onClick={openNew} className="flex items-center gap-1.5 text-xs font-medium bg-violet-600 text-white px-3 py-1.5 rounded-lg hover:bg-violet-700 transition-colors">
            <Plus size={13} /> خبر جديد
          </button>
        }
      >
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">لا توجد أخبار بعد. أضف خبراً جديداً.</p>
        )}
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div key={item.id} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border border-border bg-muted/20 group transition-opacity ${item.enabled === false ? 'opacity-50' : ''}`}>
              <div className={`h-8 w-1.5 rounded-full bg-gradient-to-b ${item.color || 'from-violet-500 to-indigo-600'} flex-shrink-0`} />
              <GripVertical size={14} className="text-muted-foreground flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium text-foreground truncate">{item.title || '(بدون عنوان)'}</p>
                  {item.enabled === false && <span className="text-[10px] font-semibold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded-full flex-shrink-0">موقوف</span>}
                </div>
                <p className="text-xs text-muted-foreground">{TYPE_OPTIONS.find(t => t.type === item.type)?.label} {item.date && `· ${item.date}`}</p>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => toggle(item.id)} title={item.enabled === false ? 'إظهار' : 'إخفاء'} className={`p-1 transition-colors ${item.enabled === false ? 'text-amber-500 hover:text-amber-400' : 'hover:text-emerald-500 text-muted-foreground'}`}>{item.enabled === false ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                <button onClick={() => move(idx, -1)} className="p-1 hover:text-foreground text-muted-foreground"><ChevronUp size={14} /></button>
                <button onClick={() => move(idx, 1)}  className="p-1 hover:text-foreground text-muted-foreground"><ChevronDown size={14} /></button>
                <button onClick={() => openEdit(item)} className="p-1 hover:text-blue-500 text-muted-foreground"><Edit3 size={14} /></button>
                <button onClick={() => remove(item.id)} className="p-1 hover:text-red-500 text-muted-foreground"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <AnimatePresence>
        {editing && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
            <Card
              title={editing === '__new__' ? 'إضافة خبر جديد' : 'تعديل الخبر'}
              action={
                <div className="flex items-center gap-2">
                  {dirty && <span className="text-xs text-amber-500 font-medium">● غير محفوظ</span>}
                  <button onClick={() => setEditing(null)} className="p-1.5 hover:text-foreground text-muted-foreground"><X size={15} /></button>
                </div>
              }
            >
              <div className="space-y-4">
                <TypeSelector value={form.type} onChange={t => patch({ type: t, imageUrl: '', videoUrl: '' })} />
                {needsText && (
                  <>
                    <Input label="العنوان" value={form.title} onChange={v => patch({ title: v })} placeholder="عنوان الخبر..." />
                    <Input label="النص" value={form.body} onChange={v => patch({ body: v })} placeholder="محتوى الخبر..." textarea />
                  </>
                )}
                {(form.type === 'image' || form.type === 'image-text') && (
                  <ImageUploader value={form.imageUrl} onChange={v => patch({ imageUrl: v })} />
                )}
                {(form.type === 'video' || form.type === 'video-text') && (
                  <VideoUploader value={form.videoUrl} onChange={v => patch({ videoUrl: v })} />
                )}
                <div className="grid grid-cols-2 gap-4">
                  <Input label="الوسم (Badge)" value={form.badge} onChange={v => patch({ badge: v })} placeholder="جديد" />
                  <Input label="التاريخ" value={form.date} onChange={v => patch({ date: v })} placeholder="١ مارس ٢٠٢٦" />
                </div>
                <ColorPicker value={form.color} onChange={v => patch({ color: v })} />
                <button onClick={save} className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors">
                  <Save size={15} /> حفظ الخبر
                </button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Announcements Editor ─────────────────────────────────────────────────────

type AnnForm = Omit<AnnouncementItem, 'id'>;
const EMPTY_ANN: AnnForm = { type: 'text', title: '', body: '', imageUrl: '', videoUrl: '', badge: '', color: 'from-violet-500 to-indigo-600' };

function AnnouncementsEditor() {
  const { content, updateAnnouncements } = usePlatformContent();
  const [items, setItems] = useState<AnnouncementItem[]>(content.announcements);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<AnnForm>(EMPTY_ANN);
  const [dirty, setDirty] = useState(false);

  // Sync when store changes (e.g. after hydration from localStorage)
  useEffect(() => { setItems(content.announcements); }, [content.announcements]);

  function patch(f: Partial<AnnForm>) { setForm(p => ({ ...p, ...f })); setDirty(true); }

  function openNew() { setEditing('__new__'); setForm(EMPTY_ANN); setDirty(false); }

  function openEdit(item: AnnouncementItem) {
    setEditing(item.id);
    setForm({ type: item.type, title: item.title, body: item.body, imageUrl: item.imageUrl, videoUrl: item.videoUrl, badge: item.badge, color: item.color });
    setDirty(false);
  }

  function save() {
    let next: AnnouncementItem[];
    if (editing === '__new__') {
      next = [...items, { ...form, id: `a${Date.now()}` }];
    } else {
      next = items.map(i => i.id === editing ? { ...i, ...form } : i);
    }
    setItems(next);
    updateAnnouncements(next);
    setEditing(null);
    setDirty(false);
    showToast('تم تحديث الإعلانات بنجاح ✓', 'success');
  }

  function remove(id: string) {
    const next = items.filter(i => i.id !== id);
    setItems(next);
    updateAnnouncements(next);
    showToast('تم حذف الإعلان ✓', 'success');
  }

  function toggle(id: string) {
    const next = items.map(i => i.id === id ? { ...i, enabled: i.enabled === false ? true : false } : i);
    setItems(next);
    updateAnnouncements(next);
  }

  function move(idx: number, dir: -1 | 1) {
    const next = [...items];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setItems(next);
    updateAnnouncements(next);
  }

  const needsText = form.type !== 'image' && form.type !== 'video';

  return (
    <div className="space-y-5">
      <Card
        title={`الإعلانات (${items.length})`}
        action={
          <button onClick={openNew} className="flex items-center gap-1.5 text-xs font-medium bg-violet-600 text-white px-3 py-1.5 rounded-lg hover:bg-violet-700 transition-colors">
            <Plus size={13} /> إعلان جديد
          </button>
        }
      >
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">لا توجد إعلانات بعد. أضف إعلاناً جديداً.</p>
        )}
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div key={item.id} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border border-border bg-muted/20 group transition-opacity ${item.enabled === false ? 'opacity-50' : ''}`}>
              <div className={`h-8 w-1.5 rounded-full bg-gradient-to-b ${item.color || 'from-violet-500 to-indigo-600'} flex-shrink-0`} />
              <GripVertical size={14} className="text-muted-foreground flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium text-foreground truncate">{item.title || '(بدون عنوان)'}</p>
                  {item.enabled === false && <span className="text-[10px] font-semibold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded-full flex-shrink-0">موقوف</span>}
                </div>
                <p className="text-xs text-muted-foreground">{TYPE_OPTIONS.find(t => t.type === item.type)?.label} {item.badge && `· ${item.badge}`}</p>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => toggle(item.id)} title={item.enabled === false ? 'إظهار' : 'إخفاء'} className={`p-1 transition-colors ${item.enabled === false ? 'text-amber-500 hover:text-amber-400' : 'hover:text-emerald-500 text-muted-foreground'}`}>{item.enabled === false ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                <button onClick={() => move(idx, -1)} className="p-1 hover:text-foreground text-muted-foreground"><ChevronUp size={14} /></button>
                <button onClick={() => move(idx, 1)}  className="p-1 hover:text-foreground text-muted-foreground"><ChevronDown size={14} /></button>
                <button onClick={() => openEdit(item)} className="p-1 hover:text-blue-500 text-muted-foreground"><Edit3 size={14} /></button>
                <button onClick={() => remove(item.id)} className="p-1 hover:text-red-500 text-muted-foreground"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <AnimatePresence>
        {editing && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
            <Card
              title={editing === '__new__' ? 'إضافة إعلان جديد' : 'تعديل الإعلان'}
              action={
                <div className="flex items-center gap-2">
                  {dirty && <span className="text-xs text-amber-500 font-medium">● غير محفوظ</span>}
                  <button onClick={() => setEditing(null)} className="p-1.5 hover:text-foreground text-muted-foreground"><X size={15} /></button>
                </div>
              }
            >
              <div className="space-y-4">
                <TypeSelector value={form.type} onChange={t => patch({ type: t, imageUrl: '', videoUrl: '' })} />
                {needsText && (
                  <>
                    <Input label="العنوان" value={form.title} onChange={v => patch({ title: v })} placeholder="عنوان الإعلان..." />
                    <Input label="النص" value={form.body} onChange={v => patch({ body: v })} placeholder="نص الإعلان..." textarea />
                  </>
                )}
                {(form.type === 'image' || form.type === 'image-text') && (
                  <ImageUploader value={form.imageUrl} onChange={v => patch({ imageUrl: v })} />
                )}
                {(form.type === 'video' || form.type === 'video-text') && (
                  <VideoUploader value={form.videoUrl} onChange={v => patch({ videoUrl: v })} />
                )}
                <Input label="الوسم (Badge)" value={form.badge} onChange={v => patch({ badge: v })} placeholder="🔥 عرض حصري" />
                <ColorPicker value={form.color} onChange={v => patch({ color: v })} />
                <button onClick={save} className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors">
                  <Save size={15} /> حفظ الإعلان
                </button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Partners Editor ───────────────────────────────────────────────────────────

const EMPTY_PARTNER: Omit<PartnerItem, 'id'> = { name: '', logoUrl: '', city: '' };

function PartnersEditor() {
  const { content, updatePartners } = usePlatformContent();
  const [items, setItems] = useState<PartnerItem[]>(content.partners ?? []);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<PartnerItem, 'id'>>(EMPTY_PARTNER);
  const [dirty, setDirty] = useState(false);

  useEffect(() => { setItems(content.partners ?? []); }, [content.partners]);

  function patch(f: Partial<Omit<PartnerItem, 'id'>>) { setForm(p => ({ ...p, ...f })); setDirty(true); }

  function openNew()  { setEditing('__new__'); setForm(EMPTY_PARTNER); setDirty(false); }
  function openEdit(item: PartnerItem) { setEditing(item.id); setForm({ name: item.name, logoUrl: item.logoUrl, city: item.city ?? '' }); setDirty(false); }

  function save() {
    if (!form.name.trim()) { showToast('أدخل اسم النادي', 'error'); return; }
    let next: PartnerItem[];
    if (editing === '__new__') {
      next = [...items, { ...form, id: `pr${Date.now()}` }];
    } else {
      next = items.map(i => i.id === editing ? { ...i, ...form } : i);
    }
    setItems(next); updatePartners(next); setEditing(null); setDirty(false);
    showToast('تم تحديث الشركاء ✓', 'success');
  }

  function remove(id: string) {
    const next = items.filter(i => i.id !== id);
    setItems(next); updatePartners(next);
    showToast('تم حذف الشريك ✓', 'success');
  }

  function toggle(id: string) {
    const next = items.map(i => i.id === id ? { ...i, enabled: i.enabled === false ? true : false } : i);
    setItems(next); updatePartners(next);
  }

  function move(idx: number, dir: -1 | 1) {
    const next = [...items];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setItems(next); updatePartners(next);
  }

  return (
    <div className="space-y-5">
      <Card
        title={`الشركاء (${items.length})`}
        action={
          <button onClick={openNew} className="flex items-center gap-1.5 text-xs font-medium bg-violet-600 text-white px-3 py-1.5 rounded-lg hover:bg-violet-700 transition-colors">
            <Plus size={13} /> شريك جديد
          </button>
        }
      >
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">لا توجد شركاء بعد. أضف نادياً شريكاً.</p>
        )}
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div key={item.id} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border border-border bg-muted/20 group transition-opacity ${item.enabled === false ? 'opacity-50' : ''}`}>
              {item.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.logoUrl} alt={item.name} className="w-8 h-8 rounded-lg object-contain flex-shrink-0 border border-border" />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-xs font-black">{item.name.slice(0, 2)}</span>
                </div>
              )}
              <GripVertical size={14} className="text-muted-foreground flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                  {item.enabled === false && <span className="text-[10px] font-semibold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded-full flex-shrink-0">موقوف</span>}
                </div>
                {item.city && <p className="text-xs text-muted-foreground">{item.city}</p>}
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => toggle(item.id)} title={item.enabled === false ? 'إظهار' : 'إخفاء'} className={`p-1 transition-colors ${item.enabled === false ? 'text-amber-500 hover:text-amber-400' : 'hover:text-emerald-500 text-muted-foreground'}`}>{item.enabled === false ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                <button onClick={() => move(idx, -1)} className="p-1 hover:text-foreground text-muted-foreground"><ChevronUp size={14} /></button>
                <button onClick={() => move(idx, 1)}  className="p-1 hover:text-foreground text-muted-foreground"><ChevronDown size={14} /></button>
                <button onClick={() => openEdit(item)} className="p-1 hover:text-blue-500 text-muted-foreground"><Edit3 size={14} /></button>
                <button onClick={() => remove(item.id)} className="p-1 hover:text-red-500 text-muted-foreground"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <AnimatePresence>
        {editing && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
            <Card
              title={editing === '__new__' ? 'إضافة شريك جديد' : 'تعديل الشريك'}
              action={
                <div className="flex items-center gap-2">
                  {dirty && <span className="text-xs text-amber-500 font-medium">● غير محفوظ</span>}
                  <button onClick={() => setEditing(null)} className="p-1.5 hover:text-foreground text-muted-foreground"><X size={15} /></button>
                </div>
              }
            >
              <div className="space-y-4">
                <Input label="اسم النادي *" value={form.name} onChange={v => patch({ name: v })} placeholder="نادي الأبطال" />
                <Input label="المدينة" value={form.city ?? ''} onChange={v => patch({ city: v })} placeholder="الرياض" />
                <ImageUploader value={form.logoUrl} onChange={v => patch({ logoUrl: v })} />
                <div className="flex justify-end gap-2 pt-2">
                  <button onClick={() => setEditing(null)} className="px-4 py-2 text-sm rounded-lg border border-border text-muted-foreground hover:text-foreground transition-colors">إلغاء</button>
                  <button onClick={save} className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-violet-600 text-white hover:bg-violet-700 transition-colors">
                    <Save size={14} /> حفظ
                  </button>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

const EMPTY_TESTIMONIAL: Omit<TestimonialItem, 'id'> = { name: '', role: '', quote: '', stars: 5, avatar: '' };
const EMPTY_FAQ: Omit<FAQItem, 'id'> = { question: '', answer: '' };

function TestimonialsEditor() {
  const { content, updateTestimonials } = usePlatformContent();
  const [items, setItems] = useState<TestimonialItem[]>(content.testimonials ?? []);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<TestimonialItem, 'id'>>(EMPTY_TESTIMONIAL);
  const [dirty, setDirty] = useState(false);

  useEffect(() => { setItems(content.testimonials ?? []); }, [content.testimonials]);

  function patch(f: Partial<Omit<TestimonialItem, 'id'>>) { setForm(p => ({ ...p, ...f })); setDirty(true); }
  function openNew()  { setEditing('__new__'); setForm(EMPTY_TESTIMONIAL); setDirty(false); }
  function openEdit(item: TestimonialItem) {
    setEditing(item.id);
    setForm({ name: item.name, role: item.role, quote: item.quote, stars: item.stars, avatar: item.avatar });
    setDirty(false);
  }

  function save() {
    if (!form.name.trim() || !form.quote.trim()) { showToast('الاسم والتوصية مطلوبان', 'error'); return; }
    const avatar = form.avatar.trim() || form.name.trim().slice(0, 1);
    let next: TestimonialItem[];
    if (editing === '__new__') {
      next = [...items, { ...form, avatar, id: `t${Date.now()}` }];
    } else {
      next = items.map(i => i.id === editing ? { ...i, ...form, avatar } : i);
    }
    setItems(next); updateTestimonials(next); setEditing(null); setDirty(false);
    showToast('تم تحديث التوصيات ✓', 'success');
  }

  function remove(id: string) {
    const next = items.filter(i => i.id !== id);
    setItems(next); updateTestimonials(next);
    showToast('تم حذف التوصية ✓', 'success');
  }

  function toggle(id: string) {
    const next = items.map(i => i.id === id ? { ...i, enabled: i.enabled === false ? true : false } : i);
    setItems(next); updateTestimonials(next);
  }

  function move(idx: number, dir: -1 | 1) {
    const next = [...items];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setItems(next); updateTestimonials(next);
  }

  return (
    <div className="space-y-5">
      <Card
        title={`التوصيات (${items.length})`}
        action={
          <button onClick={openNew} className="flex items-center gap-1.5 text-xs font-medium bg-violet-600 text-white px-3 py-1.5 rounded-lg hover:bg-violet-700 transition-colors">
            <Plus size={13} /> توصية جديدة
          </button>
        }
      >
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">لا توجد توصيات بعد. أضف أول توصية.</p>
        )}
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div key={item.id} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border border-border bg-muted/20 group transition-opacity ${item.enabled === false ? 'opacity-50' : ''}`}>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs font-black">{item.avatar || item.name.slice(0,1)}</span>
              </div>
              <GripVertical size={14} className="text-muted-foreground flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                  <div className="flex">{[...Array(item.stars)].map((_, j) => <Star key={j} size={10} fill="#fbbf24" className="text-yellow-400" />)}</div>
                  {item.enabled === false && <span className="text-[10px] font-semibold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded-full">موقوف</span>}
                </div>
                <p className="text-xs text-muted-foreground truncate">{item.role}</p>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => toggle(item.id)} className={`p-1 transition-colors ${item.enabled === false ? 'text-amber-500 hover:text-amber-400' : 'hover:text-emerald-500 text-muted-foreground'}`}>{item.enabled === false ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                <button onClick={() => move(idx, -1)} className="p-1 hover:text-foreground text-muted-foreground"><ChevronUp size={14} /></button>
                <button onClick={() => move(idx, 1)}  className="p-1 hover:text-foreground text-muted-foreground"><ChevronDown size={14} /></button>
                <button onClick={() => openEdit(item)} className="p-1 hover:text-blue-500 text-muted-foreground"><Edit3 size={14} /></button>
                <button onClick={() => remove(item.id)} className="p-1 hover:text-red-500 text-muted-foreground"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <AnimatePresence>
        {editing && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
            <Card
              title={editing === '__new__' ? 'إضافة توصية جديدة' : 'تعديل التوصية'}
              action={
                <div className="flex items-center gap-2">
                  {dirty && <span className="text-xs text-amber-500 font-medium">● غير محفوظ</span>}
                  <button onClick={() => setEditing(null)} className="p-1.5 hover:text-foreground text-muted-foreground"><X size={15} /></button>
                </div>
              }
            >
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Input label="الاسم الكامل *" value={form.name} onChange={v => patch({ name: v })} placeholder="أحمد الزهراني" />
                  <Input label="المسمى الوظيفي *" value={form.role} onChange={v => patch({ role: v })} placeholder="مدير نادي الفجر" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">عدد النجوم</label>
                  <div className="flex items-center gap-1">
                    {[1,2,3,4,5].map(n => (
                      <button key={n} type="button" onClick={() => patch({ stars: n })} className="p-0.5">
                        <Star size={20} fill={n <= form.stars ? '#fbbf24' : 'none'} className={n <= form.stars ? 'text-yellow-400' : 'text-muted-foreground'} />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">نص التوصية *</label>
                  <textarea
                    value={form.quote}
                    onChange={e => patch({ quote: e.target.value })}
                    rows={3}
                    placeholder="شارك تجربتك مع المنصة..."
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring resize-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button onClick={() => setEditing(null)} className="px-4 py-2 text-sm rounded-lg border border-border text-muted-foreground hover:text-foreground transition-colors">إلغاء</button>
                  <button onClick={save} className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-violet-600 text-white hover:bg-violet-700 transition-colors">
                    <Save size={14} /> حفظ
                  </button>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FAQEditor() {
  const { content, updateFAQ } = usePlatformContent();
  const [items, setItems] = useState<FAQItem[]>(content.faq ?? []);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<FAQItem, 'id'>>(EMPTY_FAQ);
  const [dirty, setDirty] = useState(false);

  useEffect(() => { setItems(content.faq ?? []); }, [content.faq]);

  function patch(f: Partial<Omit<FAQItem, 'id'>>) { setForm(p => ({ ...p, ...f })); setDirty(true); }
  function openNew() { setEditing('__new__'); setForm(EMPTY_FAQ); setDirty(false); }
  function openEdit(item: FAQItem) {
    setEditing(item.id);
    setForm({ question: item.question, answer: item.answer });
    setDirty(false);
  }

  function save() {
    if (!form.question.trim() || !form.answer.trim()) { showToast('السؤال والجواب مطلوبان', 'error'); return; }
    let next: FAQItem[];
    if (editing === '__new__') {
      next = [...items, { ...form, id: `fq${Date.now()}` }];
    } else {
      next = items.map(i => i.id === editing ? { ...i, ...form } : i);
    }
    setItems(next); updateFAQ(next); setEditing(null); setDirty(false);
    showToast('تم تحديث الأسئلة الشائعة ✓', 'success');
  }

  function remove(id: string) {
    const next = items.filter(i => i.id !== id);
    setItems(next); updateFAQ(next);
    showToast('تم حذف السؤال ✓', 'success');
  }

  function toggle(id: string) {
    const next = items.map(i => i.id === id ? { ...i, enabled: i.enabled === false ? true : false } : i);
    setItems(next); updateFAQ(next);
  }

  function move(idx: number, dir: -1 | 1) {
    const next = [...items];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setItems(next); updateFAQ(next);
  }

  return (
    <div className="space-y-5">
      <Card
        title={`الأسئلة الشائعة (${items.length})`}
        action={
          <button onClick={openNew} className="flex items-center gap-1.5 text-xs font-medium bg-violet-600 text-white px-3 py-1.5 rounded-lg hover:bg-violet-700 transition-colors">
            <Plus size={13} /> سؤال جديد
          </button>
        }
      >
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">لا توجد أسئلة بعد. أضف أول سؤال شائع.</p>
        )}
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div key={item.id} className={`flex items-start gap-3 px-3 py-2.5 rounded-xl border border-border bg-muted/20 group transition-opacity ${item.enabled === false ? 'opacity-50' : ''}`}>
              <HelpCircle size={15} className="text-violet-400 mt-0.5 flex-shrink-0" />
              <GripVertical size={14} className="text-muted-foreground flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium text-foreground truncate">{item.question}</p>
                  {item.enabled === false && <span className="text-[10px] font-semibold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded-full flex-shrink-0">موقوف</span>}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{item.answer}</p>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => toggle(item.id)} className={`p-1 transition-colors ${item.enabled === false ? 'text-amber-500 hover:text-amber-400' : 'hover:text-emerald-500 text-muted-foreground'}`}>{item.enabled === false ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                <button onClick={() => move(idx, -1)} className="p-1 hover:text-foreground text-muted-foreground"><ChevronUp size={14} /></button>
                <button onClick={() => move(idx, 1)}  className="p-1 hover:text-foreground text-muted-foreground"><ChevronDown size={14} /></button>
                <button onClick={() => openEdit(item)} className="p-1 hover:text-blue-500 text-muted-foreground"><Edit3 size={14} /></button>
                <button onClick={() => remove(item.id)} className="p-1 hover:text-red-500 text-muted-foreground"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <AnimatePresence>
        {editing && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
            <Card
              title={editing === '__new__' ? 'إضافة سؤال جديد' : 'تعديل السؤال'}
              action={
                <div className="flex items-center gap-2">
                  {dirty && <span className="text-xs text-amber-500 font-medium">● غير محفوظ</span>}
                  <button onClick={() => setEditing(null)} className="p-1.5 hover:text-foreground text-muted-foreground"><X size={15} /></button>
                </div>
              }
            >
              <div className="space-y-4">
                <Input label="السؤال *" value={form.question} onChange={v => patch({ question: v })} placeholder="هل أحتاج خبرة تقنية لاستخدام المنصة؟" />
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">الجواب *</label>
                  <textarea
                    value={form.answer}
                    onChange={e => patch({ answer: e.target.value })}
                    rows={4}
                    placeholder="الإجابة التفصيلية على السؤال..."
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring resize-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button onClick={() => setEditing(null)} className="px-4 py-2 text-sm rounded-lg border border-border text-muted-foreground hover:text-foreground transition-colors">إلغاء</button>
                  <button onClick={save} className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-violet-600 text-white hover:bg-violet-700 transition-colors">
                    <Save size={14} /> حفظ
                  </button>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function MediaManagerPage() {
  const [tab, setTab] = useState<'news' | 'announcements' | 'partners' | 'testimonials' | 'faq'>('news');

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-foreground">إدارة المحتوى</h1>
          <p className="text-sm text-muted-foreground mt-0.5">أضف وعدّل الأخبار والإعلانات والشركاء التي تظهر في الصفحة الرئيسية</p>
        </div>
        <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
          <Megaphone size={20} className="text-white" />
        </div>
      </div>

      <div className="flex gap-2 p-1.5 rounded-2xl bg-muted/40 border border-border w-fit">
        <TabBtn active={tab === 'news'}          icon={Newspaper}      label="الأخبار"        onClick={() => setTab('news')} />
        <TabBtn active={tab === 'announcements'} icon={Megaphone}      label="الإعلانات"      onClick={() => setTab('announcements')} />
        <TabBtn active={tab === 'partners'}      icon={Building2}      label="الشركاء"       onClick={() => setTab('partners')} />
        <TabBtn active={tab === 'testimonials'}  icon={MessageSquare}  label="التوصيات"      onClick={() => setTab('testimonials')} />
        <TabBtn active={tab === 'faq'}           icon={HelpCircle}     label="الأسئلة الشائعة" onClick={() => setTab('faq')} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          {tab === 'news'          && <NewsEditor />}
          {tab === 'announcements' && <AnnouncementsEditor />}
          {tab === 'partners'      && <PartnersEditor />}
          {tab === 'testimonials'  && <TestimonialsEditor />}
          {tab === 'faq'           && <FAQEditor />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
