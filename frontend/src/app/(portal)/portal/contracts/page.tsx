'use client';

import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText, CheckCircle2, Clock, AlertCircle, X, PenLine,
  Loader2, Lock, Star, CalendarDays, FileCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn, formatDate } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { usePlanStore } from '@/stores/plan.store';
import Link from 'next/link';
import type { MemberContract, ContractStatus } from '@atlascore/shared';

// ─── Mock data ────────────────────────────────────────────────────────────────
const MOCK_CONTRACTS: MemberContract[] = [
  {
    id: 'con1',
    template: 'tpl1',
    template_name: 'عقد الاشتراك الأساسي',
    contract_title: 'عقد اشتراك نادي الصحة — محمد العتيبي',
    member: 'm1',
    member_name: 'محمد العتيبي',
    membership: 'ms1',
    rendered_body: `
      <h2>عقد اشتراك نادي الصحة والرياضة</h2>
      <p>تم إبرام هذا العقد بين نادي الصحة والرياضة (فيما يلي "النادي") والعضو محمد العتيبي (فيما يلي "العضو").</p>
      <h3>الشروط والأحكام:</h3>
      <ol>
        <li>يلتزم العضو بسداد الاشتراك الشهري في موعده المحدد.</li>
        <li>يحق للعضو استخدام جميع مرافق النادي خلال ساعات العمل الرسمية.</li>
        <li>يلتزم العضو بالحفاظ على نظافة وسلامة مرافق النادي.</li>
        <li>يحق للنادي إلغاء العضوية في حالة مخالفة الشروط والأحكام.</li>
        <li>مدة العقد: شهر واحد قابل للتجديد التلقائي.</li>
      </ol>
      <p>بالتوقيع على هذا العقد، أقر العضو بأنه قرأ وفهم ويوافق على جميع الشروط والأحكام المذكورة أعلاه.</p>
    `,
    status: 'PENDING',
    signed_at: null,
    signature: undefined,
    issued_at: '2026-03-01T09:00:00Z',
    expires_at: '2027-03-01T09:00:00Z',
  },
  {
    id: 'con2',
    template: 'tpl2',
    template_name: 'سياسة الخصوصية وحماية البيانات',
    contract_title: 'إقرار الخصوصية — محمد العتيبي',
    member: 'm1',
    member_name: 'محمد العتيبي',
    membership: null,
    rendered_body: `
      <h2>إقرار الخصوصية وحماية البيانات</h2>
      <p>نحن في نادي الصحة والرياضة نلتزم بحماية خصوصيتك وبيانات الشخصية.</p>
      <h3>ما نجمعه:</h3>
      <ul>
        <li>البيانات الشخصية: الاسم، رقم الهاتف، البريد الإلكتروني.</li>
        <li>بيانات الحضور والنشاط في النادي.</li>
        <li>البيانات المالية لمعالجة المدفوعات.</li>
      </ul>
      <h3>كيف نستخدمها:</h3>
      <ul>
        <li>إدارة عضويتك وتقديم الخدمات.</li>
        <li>إرسال الإشعارات المتعلقة بعضويتك.</li>
        <li>تحسين خدماتنا وتجربتك.</li>
      </ul>
      <p>بتوقيعك، تمنحنا إذناً باستخدام بياناتك وفق هذه السياسة.</p>
    `,
    status: 'SIGNED',
    signed_at: '2026-02-15T14:30:00Z',
    signature: 'محمد العتيبي',
    issued_at: '2026-02-10T09:00:00Z',
    expires_at: null,
  },
];

const STATUS_MAP: Record<ContractStatus, { label: string; icon: React.ReactNode; className: string }> = {
  PENDING:  { label: 'بانتظار التوقيع', icon: <Clock size={13} />,        className: 'bg-warning/10 text-warning' },
  SIGNED:   { label: 'موقّع',            icon: <CheckCircle2 size={13} />, className: 'bg-success/10 text-success' },
  EXPIRED:  { label: 'منتهي الصلاحية',  icon: <AlertCircle size={13} />,  className: 'bg-muted text-muted-foreground' },
  REVOKED:  { label: 'ملغي',             icon: <X size={13} />,            className: 'bg-destructive/10 text-destructive' },
};

// ─── Signature Modal ──────────────────────────────────────────────────────────
function SignModal({
  contract,
  onClose,
  onSign,
  isSigning,
}: {
  contract: MemberContract;
  onClose: () => void;
  onSign: (sig: string) => void;
  isSigning: boolean;
}) {
  const [sig, setSig] = useState('');
  const [agreed, setAgreed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  // Canvas drawing helpers
  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ('touches' in e) {
      return { x: (e.touches[0].clientX - rect.left) * scaleX, y: (e.touches[0].clientY - rect.top) * scaleY };
    }
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setIsDrawing(true);
    lastPos.current = getPos(e);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!isDrawing || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(lastPos.current!.x, lastPos.current!.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    lastPos.current = pos;
    setSig(canvasRef.current.toDataURL());
  };

  const endDraw = () => setIsDrawing(false);

  const clearCanvas = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && canvasRef.current) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      setSig('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-2xl rounded-2xl border border-border bg-card shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 p-5 border-b border-border shrink-0">
          <div>
            <h2 className="font-semibold text-foreground">{contract.contract_title}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">اقرأ العقد كاملاً قبل التوقيع</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-muted text-muted-foreground transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Contract body */}
        <div className="flex-1 overflow-y-auto p-5">
          <div
            className="prose prose-sm dark:prose-invert max-w-none rounded-xl border border-border bg-muted/30 p-5 text-sm leading-relaxed"
            dangerouslySetInnerHTML={{ __html: contract.rendered_body }}
          />
        </div>

        {/* Signature section */}
        <div className="border-t border-border p-5 space-y-4 shrink-0">
          <div>
            <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
              <PenLine size={15} className="text-primary" />
              توقيعك
            </p>
            <div className="relative rounded-xl border-2 border-dashed border-border bg-background overflow-hidden" style={{ height: 120 }}>
              <canvas
                ref={canvasRef}
                width={600}
                height={120}
                className="w-full h-full cursor-crosshair touch-none"
                onMouseDown={startDraw}
                onMouseMove={draw}
                onMouseUp={endDraw}
                onMouseLeave={endDraw}
                onTouchStart={startDraw}
                onTouchMove={draw}
                onTouchEnd={endDraw}
              />
              {!sig && (
                <p className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground pointer-events-none">
                  ارسم توقيعك هنا
                </p>
              )}
              {sig && (
                <button
                  onClick={clearCanvas}
                  className="absolute top-2 left-2 rounded-lg bg-muted/80 px-2 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  مسح
                </button>
              )}
            </div>
          </div>

          {/* Agree */}
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={agreed}
              onChange={e => setAgreed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
            />
            <span className="text-xs text-muted-foreground leading-relaxed">
              أقر بأنني قرأت وفهمت وأوافق على جميع بنود وشروط هذا العقد، وأن توقيعي الإلكتروني أعلاه ملزم قانونياً.
            </span>
          </label>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={onClose}
              className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted transition-colors"
            >
              إغلاق
            </button>
            <button
              onClick={() => onSign(sig)}
              disabled={!sig || !agreed || isSigning}
              className="flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 transition-all"
            >
              {isSigning ? <Loader2 size={14} className="animate-spin" /> : <FileCheck size={14} />}
              توقيع العقد
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Locked State ─────────────────────────────────────────────────────────────
function LockedState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
      <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center">
        <Lock size={28} className="text-muted-foreground" />
      </div>
      <div>
        <h2 className="text-lg font-semibold text-foreground">عقودي</h2>
        <p className="text-sm text-muted-foreground mt-1 max-w-xs mx-auto">
          عرض وتوقيع العقود متاح في باقة <strong>احترافي</strong> أو أعلى.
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
export default function PortalContractsPage() {
  const { isGuest } = useAuthStore();
  const hasFeature = usePlanStore(s => s.hasFeature);
  const qc = useQueryClient();
  const [signing, setSigning] = useState<MemberContract | null>(null);

  // Feature gate — member_portal required (pro+)
  if (!isGuest && !hasFeature('member_portal')) {
    return <LockedState />;
  }

  return <ContractsContent isGuest={isGuest} qc={qc} signing={signing} setSigning={setSigning} />;
}

function ContractsContent({
  isGuest,
  qc,
  signing,
  setSigning,
}: {
  isGuest: boolean;
  qc: ReturnType<typeof useQueryClient>;
  signing: MemberContract | null;
  setSigning: (c: MemberContract | null) => void;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ['portal-contracts'],
    queryFn: () =>
      isGuest
        ? Promise.resolve({ results: MOCK_CONTRACTS })
        : apiClient.contracts.list(),
  });

  const contracts: MemberContract[] = data?.results ?? [];
  const pending = contracts.filter(c => c.status === 'PENDING');
  const signed = contracts.filter(c => c.status === 'SIGNED');

  const signMutation = useMutation({
    mutationFn: ({ id, signature }: { id: string; signature: string }) =>
      isGuest
        ? Promise.resolve({ id, status: 'SIGNED' as const } as MemberContract)
        : apiClient.contracts.sign(id, signature),
    onSuccess: () => {
      toast.success('تم التوقيع بنجاح!');
      setSigning(null);
      qc.invalidateQueries({ queryKey: ['portal-contracts'] });
      if (isGuest) {
        const c = MOCK_CONTRACTS.find(c => c.id === signing?.id);
        if (c) { c.status = 'SIGNED'; c.signed_at = new Date().toISOString(); }
      }
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? 'حدث خطأ أثناء التوقيع');
    },
  });

  return (
    <>
      {signing && (
        <SignModal
          contract={signing}
          onClose={() => setSigning(null)}
          onSign={(sig) => signMutation.mutate({ id: signing.id, signature: sig })}
          isSigning={signMutation.isPending}
        />
      )}

      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">عقودي</h1>
          <p className="text-sm text-muted-foreground mt-0.5">عرض وتوقيع العقود المرتبطة بعضويتك</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-warning/30 bg-warning/5 p-4">
            <p className="text-xs text-muted-foreground">بانتظار التوقيع</p>
            <p className="text-2xl font-bold text-warning mt-1">{pending.length}</p>
          </div>
          <div className="rounded-xl border border-success/30 bg-success/5 p-4">
            <p className="text-xs text-muted-foreground">موقّعة</p>
            <p className="text-2xl font-bold text-success mt-1">{signed.length}</p>
          </div>
        </div>

        {/* Pending contracts */}
        {pending.length > 0 && (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Clock size={15} className="text-warning" />
              تحتاج توقيعك
              <span className="rounded-full bg-warning/10 text-warning text-xs px-2 py-0.5">{pending.length}</span>
            </h2>
            {pending.map(c => (
              <ContractCard key={c.id} contract={c} onSign={() => setSigning(c)} />
            ))}
          </section>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="flex justify-center py-12">
            <div className="h-7 w-7 rounded-full border-4 border-emerald-600 border-t-transparent animate-spin" />
          </div>
        )}

        {/* Empty state */}
        {!isLoading && contracts.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-16 text-center">
            <FileText size={40} className="mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-sm text-muted-foreground">لا توجد عقود حالياً</p>
          </div>
        )}

        {/* Signed contracts */}
        {signed.length > 0 && (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <CheckCircle2 size={15} className="text-success" />
              العقود الموقّعة
            </h2>
            {signed.map(c => (
              <ContractCard key={c.id} contract={c} />
            ))}
          </section>
        )}
      </div>
    </>
  );
}

// ─── Contract Card ─────────────────────────────────────────────────────────────
function ContractCard({
  contract,
  onSign,
}: {
  contract: MemberContract;
  onSign?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const s = STATUS_MAP[contract.status];

  return (
    <div className={cn(
      'rounded-xl border bg-card transition-all',
      contract.status === 'PENDING' ? 'border-warning/40' : 'border-border',
    )}>
      {/* Card header */}
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className={cn('mt-0.5 h-10 w-10 rounded-xl flex items-center justify-center shrink-0',
            contract.status === 'PENDING' ? 'bg-warning/10' : 'bg-success/10')}>
            <FileText size={18} className={contract.status === 'PENDING' ? 'text-warning' : 'text-success'} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground text-sm leading-snug">{contract.contract_title}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{contract.template_name}</p>
            <div className="flex flex-wrap gap-3 mt-2">
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays size={11} />
                أُصدر: {formatDate(contract.issued_at)}
              </span>
              {contract.signed_at && (
                <span className="flex items-center gap-1 text-xs text-success">
                  <CheckCircle2 size={11} />
                  وُقِّع: {formatDate(contract.signed_at)}
                </span>
              )}
            </div>
          </div>
          {/* Status badge */}
          <span className={cn('shrink-0 flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium', s.className)}>
            {s.icon}
            {s.label}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/50">
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xs text-primary hover:underline"
          >
            {expanded ? 'إخفاء نص العقد' : 'عرض نص العقد'}
          </button>
          {contract.status === 'PENDING' && onSign && (
            <button
              onClick={onSign}
              className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-all"
            >
              <PenLine size={12} />
              توقيع الآن
            </button>
          )}
        </div>
      </div>

      {/* Expanded body */}
      {expanded && (
        <div className="border-t border-border bg-muted/30 p-5">
          <div
            className="prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed"
            dangerouslySetInnerHTML={{ __html: contract.rendered_body }}
          />
        </div>
      )}
    </div>
  );
}
