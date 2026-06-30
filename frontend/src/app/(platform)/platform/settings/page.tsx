'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, Globe, Bell, Shield, CreditCard, Database, Save } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';

const TABS = [
  { id: 'general',   label: 'عام',          icon: Globe },
  { id: 'billing',   label: 'الفوترة',       icon: CreditCard },
  { id: 'security',  label: 'الأمان',        icon: Shield },
  { id: 'notifs',    label: 'الإشعارات',     icon: Bell },
  { id: 'system',    label: 'النظام',        icon: Database },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="px-6 py-4 border-b border-border bg-muted/20">
        <h3 className="font-semibold text-foreground text-sm">{title}</h3>
      </div>
      <div className="p-6 space-y-5">{children}</div>
    </div>
  );
}

function Field({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ defaultOn = true, onChange }: { defaultOn?: boolean; onChange?: (v: boolean) => void }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <button
      onClick={() => { setOn(v => !v); onChange?.(!on); }}
      className={cn('relative w-10 h-6 rounded-full transition-colors', on ? 'bg-amber-500' : 'bg-muted')}
    >
      <span className={cn('absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all', on ? 'left-5' : 'left-1')} />
    </button>
  );
}

export default function PlatformSettings() {
  const { isGuest } = useAuthStore();
  const [tab, setTab] = useState('general');

  const handleSave = (section: string) => {
    if (isGuest) toast.info(`حفظ إعدادات ${section}`, { description: 'في وضع العرض التجريبي' });
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
          <Settings size={20} className="text-amber-500" />
          إعدادات المنصة
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">إعدادات النظام والمنصة العامة</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 flex-wrap border-b border-border pb-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              tab === id ? 'bg-amber-500 text-white' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <Icon size={14} />{label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        {tab === 'general' && (
          <>
            <Section title="معلومات المنصة">
              <Field label="اسم المنصة" description="يظهر في جميع الصفحات">
                <input defaultValue="AtlasCore" dir="ltr" className="w-48 rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500" />
              </Field>
              <Field label="اللغة الافتراضية">
                <select className="w-48 rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500">
                  <option>العربية</option>
                  <option>English</option>
                </select>
              </Field>
              <Field label="المنطقة الزمنية">
                <select className="w-48 rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500">
                  <option>Asia/Riyadh (GMT+3)</option>
                  <option>UTC</option>
                </select>
              </Field>
              <Field label="العملة الافتراضية">
                <select className="w-48 rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500">
                  <option>SAR — ريال سعودي</option>
                  <option>USD — دولار</option>
                </select>
              </Field>
            </Section>
            <Section title="التسجيل">
              <Field label="تسجيل الأندية الجديدة" description="السماح للأندية الجديدة بالتسجيل الذاتي">
                <Toggle defaultOn={true} />
              </Field>
              <Field label="التحقق من البريد الإلكتروني" description="طلب تأكيد البريد عند التسجيل">
                <Toggle defaultOn={true} />
              </Field>
              <Field label="مدة الفترة التجريبية (يوم)">
                <input type="number" defaultValue={14} className="w-24 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-500" />
              </Field>
            </Section>
          </>
        )}

        {tab === 'billing' && (
          <>
            <Section title="بوابة الدفع">
              <Field label="مزود الدفع" description="بوابة الدفع المستخدمة لتحصيل الاشتراكات">
                <select className="w-48 rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500">
                  <option>Stripe</option>
                  <option>PayTabs</option>
                  <option>HyperPay</option>
                </select>
              </Field>
              <Field label="وضع الاختبار" description="استخدام بيانات الدفع التجريبية">
                <Toggle defaultOn={true} />
              </Field>
            </Section>
            <Section title="الفواتير">
              <Field label="ضريبة القيمة المضافة (%)" description="النسبة المطبقة على جميع الاشتراكات">
                <input type="number" defaultValue={15} className="w-24 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-500" />
              </Field>
              <Field label="إرسال الفواتير تلقائياً" description="إرسال الفاتورة بالبريد عند كل دورة فوترة">
                <Toggle defaultOn={true} />
              </Field>
              <Field label="تذكير قبل انتهاء الاشتراك (يوم)">
                <input type="number" defaultValue={7} className="w-24 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-500" />
              </Field>
            </Section>
          </>
        )}

        {tab === 'security' && (
          <>
            <Section title="المصادقة">
              <Field label="المصادقة الثنائية (2FA)" description="إلزامية لمديري المنصة">
                <Toggle defaultOn={true} />
              </Field>
              <Field label="مدة الجلسة (ساعة)">
                <input type="number" defaultValue={24} className="w-24 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-500" />
              </Field>
              <Field label="الحد الأقصى لمحاولات الدخول">
                <input type="number" defaultValue={5} className="w-24 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-500" />
              </Field>
            </Section>
            <Section title="الشبكة">
              <Field label="حماية DDOS" description="تفعيل Cloudflare WAF">
                <Toggle defaultOn={true} />
              </Field>
              <Field label="تشفير البيانات في الراحة" description="تشفير AES-256 لقواعد البيانات">
                <Toggle defaultOn={true} />
              </Field>
            </Section>
          </>
        )}

        {tab === 'notifs' && (
          <Section title="إشعارات المنصة">
            {[
              { label: 'تسجيل نادٍ جديد', desc: 'إشعار عند انضمام نادٍ جديد' },
              { label: 'فشل الدفع', desc: 'تنبيه عند فشل تجديد الاشتراك' },
              { label: 'انتهاء الفترة التجريبية', desc: 'تذكير قبل انتهاء التجربة بـ 3 أيام' },
              { label: 'تقرير الإيراد الأسبوعي', desc: 'ملخص MRR كل إثنين' },
              { label: 'تنبيهات النظام', desc: 'انقطاع الخدمة أو أداء منخفض' },
            ].map(item => (
              <Field key={item.label} label={item.label} description={item.desc}>
                <Toggle defaultOn={item.label !== 'تقرير الإيراد الأسبوعي'} />
              </Field>
            ))}
          </Section>
        )}

        {tab === 'system' && (
          <>
            <Section title="قاعدة البيانات">
              <Field label="النسخ الاحتياطي التلقائي" description="نسخة احتياطية يومية على S3">
                <Toggle defaultOn={true} />
              </Field>
              <Field label="مدة الاحتفاظ بالنسخ (يوم)">
                <input type="number" defaultValue={30} className="w-24 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-500" />
              </Field>
            </Section>
            <Section title="الأداء">
              <Field label="Redis Cache" description="تفعيل التخزين المؤقت للطلبات المتكررة">
                <Toggle defaultOn={true} />
              </Field>
              <Field label="CDN للملفات الثابتة" description="Cloudflare CDN لتسريع التحميل">
                <Toggle defaultOn={true} />
              </Field>
              <Field label="Rate Limiting" description="الحد الأقصى: 1000 طلب / ساعة للنادي الواحد">
                <Toggle defaultOn={true} />
              </Field>
            </Section>
            <div className="rounded-2xl border border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20 p-5">
              <h3 className="font-semibold text-red-600 mb-3">منطقة الخطر</h3>
              <div className="space-y-3">
                {['مسح ذاكرة Cache', 'إعادة تشغيل الخوادم', 'تصدير كل البيانات'].map(action => (
                  <button
                    key={action}
                    onClick={() => handleSave(action)}
                    className="block w-full text-right rounded-xl border border-red-200 dark:border-red-800 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                  >
                    {action}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Save button */}
        {tab !== 'system' && (
          <div className="flex justify-start">
            <button
              onClick={() => handleSave(tab)}
              className="flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <Save size={15} />
              حفظ التغييرات
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
