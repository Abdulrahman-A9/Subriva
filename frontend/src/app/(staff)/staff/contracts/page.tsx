'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText, Plus, X, Loader2, CheckCircle, Clock, AlertCircle,
  ChevronDown, ChevronUp, User, PenLine,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import type { MemberContract, ContractTemplate, ContractStatus } from '@atlascore/shared';

// ─── Guest fallback data ───────────────────────────────────────────────────────
const GUEST_TEMPLATES: ContractTemplate[] = [
  { id: 'ct1', name: 'عقد اشتراك قياسي', title: 'عقد الاشتراك في النادي', body: 'يُقرّ العضو {{member_name}} بالالتزام بأنظمة النادي...', is_default: true, is_active: true, created_at: '' },
  { id: 'ct2', name: 'عقد تدريب شخصي', title: 'عقد التدريب الشخصي', body: 'يتعهد العضو {{member_name}} بحضور جلسات التدريب...', is_default: false, is_active: true, created_at: '' },
];

const GUEST_CONTRACTS: MemberContract[] = [
  { id: 'mc1', template: 'ct1', template_name: 'عقد اشتراك قياسي', contract_title: 'عقد الاشتراك في النادي', member: 'm1', member_name: 'محمد العتيبي', rendered_body: 'يُقرّ العضو محمد العتيبي بالالتزام...', status: 'SIGNED', signed_at: '2026-01-15T10:00:00Z', issued_at: '2026-01-15T09:00:00Z', expires_at: '2027-01-15T00:00:00Z' },
  { id: 'mc2', template: 'ct1', template_name: 'عقد اشتراك قياسي', contract_title: 'عقد الاشتراك في النادي', member: 'm2', member_name: 'سارة الغامدي', rendered_body: 'يُقرّ العضو سارة الغامدي بالالتزام...', status: 'PENDING', signed_at: null, issued_at: '2026-03-01T09:00:00Z', expires_at: '2027-03-01T00:00:00Z' },
  { id: 'mc3', template: 'ct2', template_name: 'عقد تدريب شخصي', contract_title: 'عقد التدريب الشخصي', member: 'm7', member_name: 'خالد المطيري', rendered_body: 'يتعهد العضو خالد المطيري بحضور...', status: 'SIGNED', signed_at: '2026-02-01T11:00:00Z', issued_at: '2026-02-01T09:00:00Z', expires_at: null },
  { id: 'mc4', template: 'ct1', template_name: 'عقد اشتراك قياسي', contract_title: 'عقد الاشتراك في النادي', member: 'm9', member_name: 'طارق الرشيد', rendered_body: 'يُقرّ العضو طارق الرشيد بالالتزام...', status: 'EXPIRED', signed_at: '2025-03-01T10:00:00Z', issued_at: '2025-03-01T09:00:00Z', expires_at: '2026-03-01T00:00:00Z' },
];

const STATUS_CONFIG: Record<ContractStatus, { label: string; className: string; icon: typeof CheckCircle }> = {
  PENDING: { label: 'بانتظار التوقيع', className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300', icon: Clock },
  SIGNED:  { label: 'موقّع',           className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300', icon: CheckCircle },
  EXPIRED: { label: 'منتهي',           className: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400', icon: AlertCircle },
  REVOKED: { label: 'ملغي',            className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300', icon: X },
};

export default function StaffContractsPage() {
  const { isGuest } = useAuthStore();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'contracts' | 'templates'>('contracts');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [issueForm, setIssueForm] = useState({ template: '', member: '', expires_at: '' });

  // ─── Data ─────────────────────────────────────────────────────────────────
  const { data: contractsData, isLoading: loadingContracts } = useQuery({
    queryKey: ['member-contracts'],
    queryFn: () => apiClient.contracts.list(),
    staleTime: 30_000,
    enabled: !isGuest,
  });

  const { data: templatesData, isLoading: loadingTemplates } = useQuery({
    queryKey: ['contract-templates'],
    queryFn: () => apiClient.contracts.templates(),
    staleTime: 60_000,
    enabled: !isGuest,
  });

  const contracts: MemberContract[] = isGuest ? GUEST_CONTRACTS : (contractsData?.results ?? []);
  const templates: ContractTemplate[] = isGuest ? GUEST_TEMPLATES : (templatesData ?? []);

  // ─── Mutations ─────────────────────────────────────────────────────────────
  const issueMutation = useMutation({
    mutationFn: (data: { template: string; member: string; expires_at?: string }) =>
      apiClient.contracts.issue(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['member-contracts'] });
      toast.success('تم إصدار العقد بنجاح');
      setShowIssueForm(false);
      setIssueForm({ template: '', member: '', expires_at: '' });
    },
    onError: () => toast.error('فشل إصدار العقد'),
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => apiClient.contracts.revoke(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['member-contracts'] }); toast.info('تم إلغاء العقد'); },
    onError: () => toast.error('فشل إلغاء العقد'),
  });

  const handleIssue = () => {
    if (!issueForm.template || !issueForm.member) { toast.error('يرجى اختيار القالب والعضو'); return; }
    if (isGuest) { toast.info('وضع العرض'); return; }
    issueMutation.mutate({
      template: issueForm.template,
      member: issueForm.member,
      expires_at: issueForm.expires_at || undefined,
    });
  };

  const isLoading = !isGuest && (loadingContracts || loadingTemplates);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">العقود</h1>
          <p className="text-sm text-muted-foreground mt-0.5">إدارة عقود الأعضاء والتوقيعات الرقمية</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowIssueForm(v => !v)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Plus size={16} />
            إصدار عقد
          </button>
        </div>
      </div>

      {/* Issue contract form */}
      {showIssueForm && (
        <section className="rounded-xl border border-primary/30 bg-card p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">إصدار عقد جديد</h2>
            <button onClick={() => setShowIssueForm(false)} className="text-muted-foreground hover:text-foreground"><X size={16} /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">قالب العقد *</label>
              <select
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={issueForm.template}
                onChange={e => setIssueForm(f => ({ ...f, template: e.target.value }))}
              >
                <option value="">اختر قالباً...</option>
                {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">معرّف العضو *</label>
              <input
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                placeholder="UUID أو رقم العضو..."
                value={issueForm.member}
                onChange={e => setIssueForm(f => ({ ...f, member: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">تاريخ الانتهاء (اختياري)</label>
              <input type="date" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" value={issueForm.expires_at} onChange={e => setIssueForm(f => ({ ...f, expires_at: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button
              onClick={handleIssue}
              disabled={issueMutation.isPending}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              {issueMutation.isPending && <Loader2 size={14} className="animate-spin" />}
              إصدار العقد
            </button>
            <button onClick={() => setShowIssueForm(false)} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted/50 transition-colors">إلغاء</button>
          </div>
        </section>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-muted/50 rounded-xl p-1 w-fit">
        {(['contracts', 'templates'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              tab === t ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t === 'contracts' ? `عقود الأعضاء (${contracts.length})` : `القوالب (${templates.length})`}
          </button>
        ))}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={32} className="animate-spin text-primary/60" />
        </div>
      )}

      {/* Contracts list */}
      {!isLoading && tab === 'contracts' && (
        <div className="space-y-2">
          {contracts.length === 0 && (
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <FileText size={40} className="mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground text-sm">لا توجد عقود بعد</p>
            </div>
          )}
          {contracts.map(c => {
            const isExp = expanded === c.id;
            const sc = STATUS_CONFIG[c.status];
            const Ic = sc.icon;
            return (
              <div key={c.id} className="rounded-xl border border-border bg-card overflow-hidden">
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setExpanded(isExp ? null : c.id)}
                >
                  <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <FileText size={16} className="text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{c.contract_title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <User size={11} />{c.member_name}
                      </span>
                      <span className="text-xs text-muted-foreground">·</span>
                      <span className="text-xs text-muted-foreground">{c.template_name}</span>
                    </div>
                  </div>
                  <span className={`shrink-0 flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${sc.className}`}>
                    <Ic size={11} />
                    {sc.label}
                  </span>
                  {isExp ? <ChevronUp size={16} className="text-muted-foreground" /> : <ChevronDown size={16} className="text-muted-foreground" />}
                </div>
                {isExp && (
                  <div className="border-t border-border px-4 pb-4 pt-3 space-y-3 bg-muted/20">
                    <p className="text-xs text-muted-foreground">صدر: {new Date(c.issued_at).toLocaleDateString('ar-SA')}</p>
                    {c.signed_at && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <PenLine size={11} />
                        تاريخ التوقيع: {new Date(c.signed_at).toLocaleDateString('ar-SA')}
                      </p>
                    )}
                    {c.expires_at && (
                      <p className="text-xs text-muted-foreground">تاريخ الانتهاء: {new Date(c.expires_at).toLocaleDateString('ar-SA')}</p>
                    )}
                    {/* Contract body preview */}
                    <div className="rounded-lg bg-background border border-border p-3 max-h-32 overflow-y-auto">
                      <p className="text-xs text-foreground/80 leading-relaxed whitespace-pre-line">{c.rendered_body.slice(0, 300)}{c.rendered_body.length > 300 ? '...' : ''}</p>
                    </div>
                    {c.status === 'PENDING' && (
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => { if (isGuest) { toast.info('وضع العرض'); return; } revokeMutation.mutate(c.id); }}
                          disabled={revokeMutation.isPending}
                          className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-60 transition-colors"
                        >
                          <X size={12} />
                          إلغاء العقد
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Templates list */}
      {!isLoading && tab === 'templates' && (
        <div className="space-y-2">
          {templates.length === 0 && (
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <FileText size={40} className="mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground text-sm">لا توجد قوالب</p>
            </div>
          )}
          {templates.map(t => (
            <div key={t.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">{t.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{t.title}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {t.is_default && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">افتراضي</span>
                  )}
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${t.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {t.is_active ? 'نشط' : 'معطل'}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground line-clamp-2">{t.body.slice(0, 120)}...</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
