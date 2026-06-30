'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Users, Receipt, PackageCheck, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { MOCK_MEMBERS, MOCK_INVOICES, MOCK_MEMBERSHIPS } from '@/lib/mock-data';

type Result = {
  id: string;
  label: string;
  sub: string;
  category: 'members' | 'invoices' | 'subscriptions';
  href: string;
  icon: React.ElementType;
};

const CATEGORY_LABEL: Record<Result['category'], string> = {
  members:       'الأعضاء',
  invoices:      'الفواتير',
  subscriptions: 'الاشتراكات',
};

/** Fallback guest search against mock data */
function searchMock(q: string): Result[] {
  if (!q.trim()) return [];
  const lower = q.toLowerCase();

  const members: Result[] = (MOCK_MEMBERS as unknown as Record<string, string>[])
    .filter(m => (m.full_name ?? '').includes(q) || (m.phone ?? '').includes(q) || (m.member_number ?? '').includes(q))
    .slice(0, 4)
    .map(m => ({ id: `m-${m.id}`, label: m.full_name, sub: m.member_number ?? m.phone ?? '', category: 'members', href: `/members/${m.id}`, icon: Users }));

  const invoices: Result[] = (MOCK_INVOICES as unknown as Record<string, string>[])
    .filter(i => (i.invoice_number ?? '').toLowerCase().includes(lower) || (i.member_name ?? '').includes(q))
    .slice(0, 3)
    .map(i => ({ id: `i-${i.id}`, label: i.invoice_number ?? `فاتورة #${i.id}`, sub: i.member_name ?? '', category: 'invoices', href: '/billing', icon: Receipt }));

  const subs: Result[] = (MOCK_MEMBERSHIPS as unknown as Record<string, string>[])
    .filter(ms => (ms.plan_name ?? '').includes(q))
    .slice(0, 3)
    .map(ms => ({ id: `s-${ms.id}`, label: ms.plan_name, sub: ms.status, category: 'subscriptions', href: '/subscriptions', icon: PackageCheck }));

  return [...members, ...invoices, ...subs];
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();
  const { isGuest } = useAuthStore();

  // Keyboard shortcut: Ctrl+K / Cmd+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
    else { setQuery(''); setResults([]); setActive(0); setLoading(false); }
  }, [open]);

  const performSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); setLoading(false); return; }

    if (isGuest) {
      setResults(searchMock(q));
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // Run member + invoice searches in parallel
      const [membersData, invoicesData] = await Promise.all([
        apiClient.members.list({ search: q, page_size: 5 }),
        apiClient.billing.invoices({ search: q, page_size: 3 } as Record<string, string | number | boolean>),
      ]);

      const memberResults: Result[] = (membersData?.results ?? []).map(m => ({
        id: `m-${m.id}`,
        label: m.full_name,
        sub: m.member_number ?? m.phone ?? '',
        category: 'members',
        href: `/members/${m.id}`,
        icon: Users,
      }));

      const invoiceResults: Result[] = (invoicesData?.results ?? []).map(inv => ({
        id: `i-${inv.id}`,
        label: inv.invoice_number ?? `فاتورة`,
        sub: inv.member_name ?? '',
        category: 'invoices',
        href: `/billing/${inv.id}`,
        icon: Receipt,
      }));

      setResults([...memberResults, ...invoiceResults]);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [isGuest]);

  const handleQuery = useCallback((v: string) => {
    setQuery(v);
    setActive(0);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!v.trim()) { setResults([]); setLoading(false); return; }
    setLoading(true);
    debounceRef.current = setTimeout(() => performSearch(v), 300);
  }, [performSearch]);

  const navigate = useCallback((href: string) => {
    router.push(href);
    setOpen(false);
  }, [router]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, results.length - 1)); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
    if (e.key === 'Enter' && results[active]) navigate(results[active].href);
  };

  if (!open) return null;

  const grouped = results.reduce<Record<string, Result[]>>((acc, r) => {
    if (!acc[r.category]) acc[r.category] = [];
    acc[r.category].push(r);
    return acc;
  }, {});

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-24 px-4 bg-black/50 backdrop-blur-sm"
      onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false); }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          {loading
            ? <Loader2 size={16} className="text-muted-foreground shrink-0 animate-spin" />
            : <Search size={16} className="text-muted-foreground shrink-0" />
          }
          <input
            ref={inputRef}
            value={query}
            onChange={e => handleQuery(e.target.value)}
            onKeyDown={onKey}
            placeholder="ابحث عن عضو، فاتورة، اشتراك..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
          {query && (
            <button onClick={() => handleQuery('')} className="text-muted-foreground hover:text-foreground">
              <X size={14} />
            </button>
          )}
          <kbd className="hidden sm:flex items-center rounded border border-border px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground bg-muted">
            Esc
          </kbd>
        </div>

        {/* Results */}
        {query && (
          <div className="max-h-80 overflow-y-auto">
            {results.length === 0 && !loading ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                لا توجد نتائج لـ "{query}"
              </div>
            ) : (
              Object.entries(grouped).map(([cat, items]) => (
                <div key={cat}>
                  <p className="px-4 py-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide bg-muted/30">
                    {CATEGORY_LABEL[cat as Result['category']]}
                  </p>
                  {items.map((r) => {
                    const Icon = r.icon;
                    const idx = results.indexOf(r);
                    return (
                      <button
                        key={r.id}
                        onClick={() => navigate(r.href)}
                        onMouseEnter={() => setActive(idx)}
                        className={cn(
                          'w-full flex items-center gap-3 px-4 py-2.5 text-right transition-colors',
                          idx === active ? 'bg-muted' : 'hover:bg-muted/50',
                        )}
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                          <Icon size={13} className="text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{r.label}</p>
                          {r.sub && <p className="text-xs text-muted-foreground truncate">{r.sub}</p>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        )}

        {/* Footer hint */}
        {!query && (
          <div className="px-4 py-4 text-center text-xs text-muted-foreground space-y-1">
            <p>ابدأ بالكتابة للبحث في الأعضاء والفواتير والاشتراكات</p>
            <p className="flex items-center justify-center gap-2">
              <kbd className="rounded border border-border px-1.5 py-0.5 font-mono bg-muted">â†‘â†“</kbd>
              للتنقل
              <kbd className="rounded border border-border px-1.5 py-0.5 font-mono bg-muted">↵</kbd>
              للانتقال
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

