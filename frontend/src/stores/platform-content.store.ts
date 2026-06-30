import { create } from 'zustand';
import { persist, type StorageValue } from 'zustand/middleware';

export type MediaContentType = 'text' | 'image' | 'image-text' | 'video' | 'video-text';

export interface NewsItem {
  id: string;
  type: MediaContentType;
  title: string;
  body: string;
  imageUrl: string;
  videoUrl: string;
  date: string;
  badge: string;
  color: string;
  enabled?: boolean; // undefined / true = shown, false = hidden
}

export interface AnnouncementItem {
  id: string;
  type: MediaContentType;
  title: string;
  body: string;
  imageUrl: string;
  videoUrl: string;
  badge: string;
  color: string;
  enabled?: boolean;
}

export interface PlanItem {
  id: string;
  name: string;
  price: string;
  desc: string;
  highlighted: boolean;
  badge: string;
  features: string[];
}

export interface FeatureItem {
  id: string;
  title: string;
  desc: string;
  icon: string;
  color: string;
  shadow?: string;
}

export interface StatItem {
  id: string;
  number: string;
  label: string;
}

export interface PartnerItem {
  id: string;
  name: string;
  logoUrl: string;
  city?: string;
  enabled?: boolean;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  quote: string;
  stars: number;      // 1–5
  avatar: string;     // initials or image URL
  enabled?: boolean;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  enabled?: boolean;
}

export interface LandingContent {
  hero: {
    tagline: string;
    brandName: string;
    description: string;
    ctaPrimary: string;
    ctaSecondary: string;
    proofRating: string;
    proofClubs: string;
  };
  stats: StatItem[];
  features: FeatureItem[];
  plans: PlanItem[];
  news: NewsItem[];
  announcements: AnnouncementItem[];
  partners: PartnerItem[];
  testimonials: TestimonialItem[];
  faq: FAQItem[];
  contact: {
    email: string;
    phone: string;
    whatsapp: string;
    address: string;
  };
  seo: {
    title: string;
    description: string;
    keywords: string;
  };
}

export interface FeatureFlag {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
  category: 'landing' | 'platform' | 'member' | 'billing';
}

interface PlatformContentState {
  content: LandingContent;
  flags: FeatureFlag[];
  setContent: (content: LandingContent) => void;
  updateHero: (hero: Partial<LandingContent['hero']>) => void;
  updateStats: (stats: StatItem[]) => void;
  updateFeatures: (features: FeatureItem[]) => void;
  updatePlans: (plans: PlanItem[]) => void;
  updateNews: (news: NewsItem[]) => void;
  updateAnnouncements: (announcements: AnnouncementItem[]) => void;
  updatePartners: (partners: PartnerItem[]) => void;
  updateTestimonials: (testimonials: TestimonialItem[]) => void;
  updateFAQ: (faq: FAQItem[]) => void;
  updateContact: (contact: Partial<LandingContent['contact']>) => void;
  updateSeo: (seo: Partial<LandingContent['seo']>) => void;
  toggleFlag: (id: string) => void;
  resetToDefault: () => void;
}

const DEFAULT_CONTENT: LandingContent = {
  hero: {
    tagline: 'أدِر ناديك بذكاء وكفاءة',
    brandName: 'SUBRIVE',
    description: 'إدارة الأعضاء · الحضور · الفواتير · التدريب',
    ctaPrimary: 'ابدأ تجربتك المجانية',
    ctaSecondary: 'شاهد العرض التجريبي',
    proofRating: '٤.٩/٥ من ٢٤ نادٍ',
    proofClubs: '٢٤',
  },
  stats: [
    { id: 's1', number: '٢٤+',   label: 'نادي يستخدم المنصة' },
    { id: 's2', number: '٣٨٠٠+', label: 'عضو مُدار' },
    { id: 's3', number: '٩٩.٩٪', label: 'وقت التشغيل' },
    { id: 's4', number: '٤.٩',   label: 'تقييم المستخدمين' },
  ],
  features: [
    { id: 'f1', icon: 'Users',       color: 'from-violet-500 to-purple-600', title: 'إدارة الأعضاء',       desc: 'سجّل أعضاءك، تابع اشتراكاتهم، وأرسل تنبيهات التجديد تلقائياً.' },
    { id: 'f2', icon: 'ScanLine',    color: 'from-cyan-500 to-blue-600',     title: 'تسجيل الحضور',        desc: 'حضور لحظي بـ QR Code أو RFID مع تقارير يومية وأسبوعية وشهرية.' },
    { id: 'f3', icon: 'Receipt',     color: 'from-emerald-500 to-teal-600',  title: 'الفواتير والمدفوعات', desc: 'أصدر فواتير إلكترونية متوافقة ضريبياً وتابع المستحقات بدقة.' },
    { id: 'f4', icon: 'Dumbbell',    color: 'from-orange-500 to-red-500',    title: 'جلسات التدريب',       desc: 'ربط المدربين بأعضائهم وجدولة الجلسات مع إشعارات تلقائية.' },
    { id: 'f5', icon: 'BarChart3',   color: 'from-pink-500 to-rose-600',     title: 'تقارير ذكية',          desc: 'لوحة تحليلية شاملة للإيرادات والحضور ومعدل الاحتفاظ بالأعضاء.' },
    { id: 'f6', icon: 'Bell',        color: 'from-yellow-500 to-amber-600',  title: 'الإعلانات الفورية',   desc: 'أرسل إعلانات فورية للموظفين أو الأعضاء مع تحكم كامل في الجمهور.' },
    { id: 'f7', icon: 'ShieldCheck', color: 'from-indigo-500 to-blue-600',   title: 'أمان متعدد الأدوار',  desc: 'صلاحيات مخصصة لكل دور: مدير، موظف، كاشير، مدرب، وعضو.' },
    { id: 'f8', icon: 'Smartphone',  color: 'from-violet-500 to-pink-600',   title: 'بوابة الأعضاء',       desc: 'تطبيق ويب للأعضاء لمتابعة اشتراكاتهم وجلساتهم وفواتيرهم.' },
  ],
  plans: [
    { id: 'p1', name: 'أساسية',   price: '١٩٩', desc: 'للأندية الناشئة', highlighted: false, badge: '', features: ['١٠٠ عضو', '٣ موظفين', 'إدارة الحضور', 'الفواتير الأساسية', 'تقرير شهري', 'دعم البريد الإلكتروني'] },
    { id: 'p2', name: 'احترافية', price: '٣٩٩', desc: 'الأكثر شيوعاً',  highlighted: true,  badge: '⭐ الأفضل', features: ['٥٠٠ عضو', '١٠ موظفين', 'كل مميزات الأساسية', 'جلسات التدريب', 'تقارير متقدمة', 'بوابة الأعضاء', 'إعلانات فورية', 'دعم أولوية ٢٤/٧'] },
    { id: 'p3', name: 'مؤسسية',   price: '٧٩٩', desc: 'للأندية الكبرى', highlighted: false, badge: '', features: ['أعضاء غير محدودين', 'موظفون غير محدودين', 'كل المميزات', 'فروع متعددة', 'API مخصص', 'WhiteLabel كامل', 'مدير حساب مخصص', 'SLA 99.9%'] },
  ],
  news: [
    { id: 'n1', type: 'image-text', title: 'إطلاق الإصدار 2.0', body: 'أعلنا اليوم عن إطلاق الإصدار الثاني من منصة SUBRIVE بمميزات جديدة وتجربة أسرع وأسلس لجميع مستخدمي الأندية الرياضية.', imageUrl: 'https://picsum.photos/seed/gym1/800/450', videoUrl: '', date: '١ مارس ٢٠٢٦', badge: 'جديد', color: 'from-violet-500 to-indigo-600' },
    { id: 'n2', type: 'image-text', title: 'شراكة مع اتحاد الأندية السعودية', body: 'يسعدنا الإعلان عن شراكة استراتيجية مع اتحاد الأندية الرياضية السعودية لتبني SUBRIVE كمنصة رسمية لإدارة الأندية.', imageUrl: 'https://picsum.photos/seed/sport2/800/450', videoUrl: '', date: '١٥ فبراير ٢٠٢٦', badge: 'شراكة', color: 'from-emerald-500 to-teal-600' },
    { id: 'n3', type: 'image-text', title: 'تحديث تجربة الأعضاء', body: 'أطلقنا تحديثاً شاملاً على بوابة الأعضاء يشمل واجهة جديدة وإشعارات فورية وإمكانية تجديد الاشتراك بنقرة واحدة.', imageUrl: 'https://picsum.photos/seed/members3/800/450', videoUrl: '', date: '٢ يناير ٢٠٢٦', badge: 'تحديث', color: 'from-cyan-500 to-blue-600' },
  ],
  announcements: [
    { id: 'a1', type: 'image-text', title: 'عرض لمدة محدودة — خصم ٣٠٪', body: 'احصل على خصم ٣٠٪ على باقة الاحترافية عند الاشتراك خلال شهر مارس. سارع قبل انتهاء العرض!', imageUrl: 'https://picsum.photos/seed/offer1/800/450', videoUrl: '', badge: '🔥 عرض حصري', color: 'from-orange-500 to-red-500' },
    { id: 'a2', type: 'image-text', title: 'نسخة تجريبية مجانية لمدة ٣٠ يوماً', body: 'جرّب جميع مميزات المنصة مجاناً لمدة ٣٠ يوماً كاملاً دون الحاجة لبطاقة ائتمان. ابدأ الآن!', imageUrl: 'https://picsum.photos/seed/free2/800/450', videoUrl: '', badge: '🎁 مجاني', color: 'from-violet-500 to-purple-600' },
    { id: 'a3', type: 'image-text', title: 'ورشة عمل مجانية للمديرين', body: 'انضم إلى ورشة عمل مجانية عبر الإنترنت نشرح فيها كيفية الاستفادة القصوى من منصة SUBRIVE لتنمية ناديك.', imageUrl: 'https://picsum.photos/seed/workshop3/800/450', videoUrl: '', badge: '📅 حدث', color: 'from-pink-500 to-rose-600' },
  ],
  partners: [
    { id: 'pr1', name: 'نادي الأبطال', logoUrl: '', city: 'الرياض' },
    { id: 'pr2', name: 'FitZone', logoUrl: '', city: 'جدة' },
    { id: 'pr3', name: 'هيرو جيم', logoUrl: '', city: 'الدمام' },
    { id: 'pr4', name: 'PowerHouse', logoUrl: '', city: 'مكة' },
    { id: 'pr5', name: 'نادي النجوم', logoUrl: '', city: 'المدينة' },
    { id: 'pr6', name: 'EliteGym', logoUrl: '', city: 'تبوك' },
  ],
  testimonials: [
    { id: 't1', name: 'أحمد الزهراني', role: 'مالك نادي الفجر', avatar: 'أ', stars: 5,
      quote: 'SUBRIVE حوّلت طريقة إدارتي للنادي. الأعضاء الآن يجددون اشتراكاتهم بأنفسهم وانخفضت نسبة التسرب ٤٠٪ خلال ٣ أشهر.' },
    { id: 't2', name: 'سلمى المانع',   role: 'مديرة LeadyFit',  avatar: 'س', stars: 5,
      quote: 'أفضل استثمار لنادي النساء. لوحة التحكم واضحة، والتقارير دقيقة، والدعم الفني يرد في دقائق.' },
    { id: 't3', name: 'فهد الشمري',    role: 'مؤسس نادي القوة', avatar: 'ف', stars: 5,
      quote: 'جربت منصات عديدة لكن SUBRIVE الوحيدة التي فهمت متطلبات السوق السعودي. الفوترة الإلكترونية وZATCA جاهزة من البداية.' },
  ],
  faq: [
    { id: 'fq1', question: 'هل أحتاج خبرة تقنية لاستخدام المنصة؟',
      answer: 'لا على الإطلاق. المنصة مصممة للمديرين والموظفين دون أي خلفية تقنية. ستحتاج ساعتين لإعداد ناديك كاملاً.' },
    { id: 'fq2', question: 'هل يمكنني استيراد بياناتي الحالية؟',
      answer: 'نعم، ندعم الاستيراد من Excel/CSV للأعضاء وبياناتهم. يمكنك أيضاً طلب مساعدة فريقنا للنقل المجاني.' },
    { id: 'fq3', question: 'هل الفواتير الإلكترونية متوافقة مع ZATCA؟',
      answer: 'نعم، جميع الفواتير المُصدَرة من SUBRIVE متوافقة مع متطلبات هيئة الزكاة والضريبة والجمارك بالكامل.' },
    { id: 'fq4', question: 'ماذا يحدث لبياناتي عند إلغاء الاشتراك؟',
      answer: 'بياناتك ملكك. عند الإلغاء يمكنك تصدير كاملها بصيغة CSV/Excel، وتُحذف من خوادمنا بعد ٩٠ يوماً.' },
    { id: 'fq5', question: 'هل يوجد حد لعدد الأعضاء في كل خطة؟',
      answer: 'نعم، الأساسية حتى ١٠٠ عضو، الاحترافية ٥٠٠ عضو، والمؤسسية غير محدودة. يمكن الترقية في أي وقت.' },
    { id: 'fq6', question: 'ما مدة فترة التجربة المجانية؟',
      answer: '١٤ يوماً كاملاً مع وصول لجميع مميزات خطة الاحترافية، دون الحاجة لبطاقة ائتمان.' },
  ],
  contact: {
    email: 'support@subrive.sa',
    phone: '+966 5X XXX XXXX',
    whatsapp: '966500000000',
    address: 'الرياض، المملكة العربية السعودية',
  },
  seo: {
    title: 'SUBRIVE — منصة إدارة الأندية الرياضية',
    description: 'منصة SaaS متكاملة لإدارة الأندية الرياضية',
    keywords: 'إدارة أندية، نظام رياضي، اشتراكات، SUBRIVE',
  },
};

const DEFAULT_FLAGS: FeatureFlag[] = [
  { id: 'fl1', label: 'نموذج التواصل', description: 'عرض نموذج التواصل في الصفحة الرئيسية', enabled: true, category: 'landing' },
  { id: 'fl2', label: 'قسم الشهادات',   description: 'عرض آراء العملاء', enabled: true, category: 'landing' },
  { id: 'fl3', label: 'تقييم النجوم',   description: 'عرض تقييم النجوم في الـ Hero', enabled: true, category: 'landing' },
  { id: 'fl4', label: 'زر الواتساب',   description: 'إظهار زر الواتساب في صفحة التواصل', enabled: true, category: 'landing' },
  { id: 'fl5', label: 'التجربة المجانية',  description: 'تفعيل إمكانية التجربة المجانية للأندية الجديدة', enabled: true, category: 'platform' },
  { id: 'fl6', label: 'الدفع السنوي',   description: 'عرض خيار الدفع السنوي في صفحة الباقات', enabled: false, category: 'billing' },
  { id: 'fl7', label: 'بوابة الأعضاء',  description: 'تفعيل بوابة الأعضاء الذاتية', enabled: true, category: 'member' },
  { id: 'fl8', label: 'الإشعارات الفورية', description: 'دفع الإشعارات للمتصفح', enabled: false, category: 'platform' },
  { id: 'fl9', label: 'وضع الصيانة',    description: 'تفعيل صفحة الصيانة بدلاً من الصفحة الرئيسية', enabled: false, category: 'platform' },
  { id: 'fl10', label: 'API عام',       description: 'السماح بالوصول للـ API العام', enabled: false, category: 'platform' },
];

// ── Smart storage: strips base64 if localStorage quota is exceeded ─────────────
type StoreState = { content: LandingContent; flags: FeatureFlag[] };
function stripBase64(items: Array<{ imageUrl?: string; videoUrl?: string }>) {
  return items?.map(i => ({
    ...i,
    imageUrl: i.imageUrl?.startsWith('data:') ? '' : (i.imageUrl ?? ''),
    videoUrl: i.videoUrl?.startsWith('data:') ? '' : (i.videoUrl ?? ''),
  })) ?? [];
}
const safeStorage = {
  getItem: (name: string): StorageValue<StoreState> | null => {
    try { const v = localStorage.getItem(name); return v ? JSON.parse(v) : null; } catch { return null; }
  },
  setItem: (name: string, value: StorageValue<StoreState>): void => {
    const str = JSON.stringify(value);
    try {
      localStorage.setItem(name, str);
    } catch {
      // Quota exceeded — save without base64 images
      try {
        const safe = JSON.parse(str) as { state?: { content?: { news?: object[]; announcements?: object[] } } };
        if (safe?.state?.content) {
          safe.state.content.news = stripBase64(safe.state.content.news ?? []);
          safe.state.content.announcements = stripBase64(safe.state.content.announcements ?? []);
        }
        localStorage.setItem(name, JSON.stringify(safe));
      } catch { /* give up silently */ }
    }
  },
  removeItem: (name: string): void => { try { localStorage.removeItem(name); } catch { /* */ } },
};

export const usePlatformContent = create<PlatformContentState>()(
  persist(
    (set) => ({
      content: DEFAULT_CONTENT,
      flags: DEFAULT_FLAGS,

      setContent: (content) => set({ content }),

      updateHero: (hero) =>
        set((s) => ({ content: { ...s.content, hero: { ...s.content.hero, ...hero } } })),

      updateStats: (stats) =>
        set((s) => ({ content: { ...s.content, stats } })),

      updateFeatures: (features) =>
        set((s) => ({ content: { ...s.content, features } })),

      updatePlans: (plans) =>
        set((s) => ({ content: { ...s.content, plans } })),

      updateNews: (news) =>
        set((s) => ({ content: { ...s.content, news } })),

      updateAnnouncements: (announcements) =>
        set((s) => ({ content: { ...s.content, announcements } })),

      updatePartners: (partners) =>
        set((s) => ({ content: { ...s.content, partners } })),

      updateTestimonials: (testimonials) =>
        set((s) => ({ content: { ...s.content, testimonials } })),

      updateFAQ: (faq) =>
        set((s) => ({ content: { ...s.content, faq } })),

      updateContact: (contact) =>
        set((s) => ({ content: { ...s.content, contact: { ...s.content.contact, ...contact } } })),

      updateSeo: (seo) =>
        set((s) => ({ content: { ...s.content, seo: { ...s.content.seo, ...seo } } })),

      toggleFlag: (id) =>
        set((s) => ({ flags: s.flags.map(f => f.id === id ? { ...f, enabled: !f.enabled } : f) })),

      resetToDefault: () => set({ content: DEFAULT_CONTENT, flags: DEFAULT_FLAGS }),
    }),
    {
      name: 'subrive-platform-content',
      storage: safeStorage,
      version: 7,
      migrate: (persisted, version): StoreState => {
        const p = persisted as Partial<StoreState>;
        if (version < 5) {
          const content = p?.content;
          if (content) {
            // Reset if all images empty OR if any contain broken unsplash URLs
            const hasUnsplash =
              (content.announcements ?? []).some((a: { imageUrl?: string }) => a.imageUrl?.includes('unsplash')) ||
              (content.news ?? []).some((n: { imageUrl?: string }) => n.imageUrl?.includes('unsplash'));
            const hasNoImages =
              (content.announcements ?? []).every((a: { imageUrl?: string }) => !a.imageUrl) &&
              (content.news ?? []).every((n: { imageUrl?: string }) => !n.imageUrl);
            if (hasNoImages || hasUnsplash) {
              return { content: { ...DEFAULT_CONTENT, ...content, news: DEFAULT_CONTENT.news, announcements: DEFAULT_CONTENT.announcements }, flags: p.flags ?? DEFAULT_FLAGS };
            }
          }
        }
        const saved = (p.content ?? {}) as Partial<LandingContent>;
        // Never let empty arrays override defaults
        const news = Array.isArray(saved.news) && saved.news.length > 0 ? saved.news : DEFAULT_CONTENT.news;
        const announcements = Array.isArray(saved.announcements) && saved.announcements.length > 0 ? saved.announcements : DEFAULT_CONTENT.announcements;
        const partners      = Array.isArray(saved.partners)      ? saved.partners      : DEFAULT_CONTENT.partners;
        const testimonials  = Array.isArray(saved.testimonials)  ? saved.testimonials  : DEFAULT_CONTENT.testimonials;
        const faq           = Array.isArray(saved.faq)           ? saved.faq           : DEFAULT_CONTENT.faq;
        return { content: { ...DEFAULT_CONTENT, ...saved, news, announcements, partners, testimonials, faq }, flags: p.flags ?? DEFAULT_FLAGS };
      },
    }
  )
);
