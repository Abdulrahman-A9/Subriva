'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { OTPInput, SlotProps } from 'input-otp';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useTenantStore } from '@/stores/tenant.store';

function Slot(props: SlotProps) {
  return (
    <div
      className={cn(
        'relative w-12 h-14 text-2xl font-bold rounded-lg border bg-background text-foreground flex items-center justify-center transition-all duration-150',
        props.isActive
          ? 'border-primary ring-2 ring-ring'
          : 'border-border',
        props.char ? 'text-foreground' : 'text-muted-foreground'
      )}
    >
      {props.char ?? <span className="opacity-20">0</span>}
      {props.hasFakeCaret && (
        <div className="absolute inset-0 flex items-center justify-center animate-caret-blink">
          <div className="w-px h-6 bg-foreground" />
        </div>
      )}
    </div>
  );
}

function TwoFAForm() {
  const router = useRouter();
  const params = useSearchParams();
  const userId = params.get('userId');
  const { verify2FA, isLoading } = useAuthStore();
  const { fetchTenant } = useTenantStore();
  const [value, setValue] = useState('');

  useEffect(() => {
    if (!userId) router.replace('/login');
  }, [userId, router]);

  const handleComplete = async (code: string) => {
    if (!userId) return;
    try {
      await verify2FA(userId, code);
      await fetchTenant();
      router.push('/dashboard');
    } catch {
      toast.error('رمز التحقق غير صحيح، حاول مjdedددً');
      setValue('');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="card-hover rounded-2xl border border-border bg-card p-8 shadow-xl text-center"
    >
      <div className="mb-6 flex flex-col items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
          <ShieldCheck className="text-primary" size={28} />
        </div>
        <h1 className="text-2xl font-bold text-foreground">التحقق بخطوتين</h1>
        <p className="text-sm text-muted-foreground max-w-xs">
          أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة الخاص بك
        </p>
      </div>

      <div className="flex justify-center">
        <OTPInput
          maxLength={6}
          value={value}
          onChange={setValue}
          onComplete={handleComplete}
          disabled={isLoading}
          containerClassName="flex gap-2 dir-ltr"
          render={({ slots }) => slots.map((slot, i) => <Slot key={i} {...slot} />)}
        />
      </div>

      {isLoading && (
        <div className="mt-6 flex items-center justify-center gap-2 text-muted-foreground text-sm">
          <Loader2 size={16} className="animate-spin" />
          جارٍ التحقق...
        </div>
      )}

      <button
        type="button"
        onClick={() => router.replace('/login')}
        className="mt-6 text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        العودة لتسجيل الدخول
      </button>
    </motion.div>
  );
}

export default function TwoFAPage() {
  return (
    <Suspense>
      <TwoFAForm />
    </Suspense>
  );
}
