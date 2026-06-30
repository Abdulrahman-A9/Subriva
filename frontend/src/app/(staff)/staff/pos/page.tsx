'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ShoppingCart, Search, Plus, Minus, Trash2, CreditCard,
  Banknote, Smartphone, Loader2, CheckCircle, TrendingUp, Package,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import type { Product, ProductCategory, PosSummary } from '@atlascore/shared';

// ─── Guest fallback data ───────────────────────────────────────────────────────
const GUEST_CATEGORIES: ProductCategory[] = [
  { id: 'pc1', name: 'مشروبات', icon: '🥤', order: 1 },
  { id: 'pc2', name: 'مكملات غذائية', icon: '💊', order: 2 },
  { id: 'pc3', name: 'ملابس رياضية', icon: '👕', order: 3 },
  { id: 'pc4', name: 'معدات', icon: '🏋️', order: 4 },
];

const GUEST_PRODUCTS: Product[] = [
  { id: 'p1', category: 'pc1', category_name: 'مشروبات', name: 'ماء معدني 500مل', sku: 'DRK001', price: 3, cost_price: 1, stock: 150, track_stock: true, is_active: true, created_at: '' },
  { id: 'p2', category: 'pc1', category_name: 'مشروبات', name: 'مشروب طاقة', sku: 'DRK002', price: 12, cost_price: 7, stock: 48, track_stock: true, is_active: true, created_at: '' },
  { id: 'p3', category: 'pc1', category_name: 'مشروبات', name: 'بروتين شيك جاهز', sku: 'DRK003', price: 25, cost_price: 15, stock: 30, track_stock: true, is_active: true, created_at: '' },
  { id: 'p4', category: 'pc2', category_name: 'مكملات غذائية', name: 'برتوين واي 1كغ', sku: 'SUP001', price: 180, cost_price: 110, stock: 15, track_stock: true, is_active: true, created_at: '' },
  { id: 'p5', category: 'pc2', category_name: 'مكملات غذائية', name: 'كرياتين 500غ', sku: 'SUP002', price: 95, cost_price: 60, stock: 22, track_stock: true, is_active: true, created_at: '' },
  { id: 'p6', category: 'pc2', category_name: 'مكملات غذائية', name: 'أحماض أمينية', sku: 'SUP003', price: 120, cost_price: 75, stock: 18, track_stock: true, is_active: true, created_at: '' },
  { id: 'p7', category: 'pc3', category_name: 'ملابس رياضية', name: 'قميص رياضي', sku: 'CLT001', price: 75, cost_price: 35, stock: 40, track_stock: true, is_active: true, created_at: '' },
  { id: 'p8', category: 'pc3', category_name: 'ملابس رياضية', name: 'شورت رياضي', sku: 'CLT002', price: 65, cost_price: 30, stock: 35, track_stock: true, is_active: true, created_at: '' },
  { id: 'p9', category: 'pc4', category_name: 'معدات', name: 'قفازات تدريب', sku: 'EQP001', price: 55, cost_price: 28, stock: 20, track_stock: true, is_active: true, created_at: '' },
  { id: 'p10', category: 'pc4', category_name: 'معدات', name: 'حزام رفع أثقال', sku: 'EQP002', price: 85, cost_price: 45, stock: 12, track_stock: true, is_active: true, created_at: '' },
];

const GUEST_SUMMARY: PosSummary = { today_revenue: 1842, today_sales: 23 };

type CartItem = { product: Product; quantity: number };
type PaymentMethod = 'CASH' | 'CARD' | 'WALLET';

const PAYMENT_METHODS: { key: PaymentMethod; label: string; icon: typeof CreditCard }[] = [
  { key: 'CASH', label: 'نقد', icon: Banknote },
  { key: 'CARD', label: 'بطاقة', icon: CreditCard },
  { key: 'WALLET', label: 'محفظة', icon: Smartphone },
];

const VAT = 0.15;

export default function StaffPosPage() {
  const { isGuest } = useAuthStore();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [discount, setDiscount] = useState(0);
  const [success, setSuccess] = useState(false);

  // ─── Data ─────────────────────────────────────────────────────────────────
  const { data: categoriesData } = useQuery({
    queryKey: ['pos-categories'],
    queryFn: () => apiClient.pos.categories(),
    staleTime: 300_000,
    enabled: !isGuest,
  });

  const { data: productsData, isLoading: loadingProducts } = useQuery({
    queryKey: ['pos-products', search, activeCategory],
    queryFn: () => apiClient.pos.products({
      ...(search ? { search } : {}),
      ...(activeCategory ? { category: activeCategory } : {}),
      is_active: true,
      page_size: 100,
    }),
    staleTime: 30_000,
    enabled: !isGuest,
  });

  const { data: summaryData } = useQuery({
    queryKey: ['pos-summary'],
    queryFn: () => apiClient.pos.summary(),
    staleTime: 30_000,
    enabled: !isGuest,
  });

  const categories: ProductCategory[] = isGuest ? GUEST_CATEGORIES : (categoriesData ?? []);
  const summary: PosSummary = isGuest ? GUEST_SUMMARY : (summaryData ?? { today_revenue: 0, today_sales: 0 });

  const allProducts: Product[] = isGuest ? GUEST_PRODUCTS : (productsData?.results ?? []);
  const products = useMemo(() => {
    let p = allProducts;
    if (activeCategory) p = p.filter(x => x.category === activeCategory);
    if (search) {
      const q = search.toLowerCase();
      p = p.filter(x => x.name.toLowerCase().includes(q) || (x.sku ?? '').toLowerCase().includes(q));
    }
    return p;
  }, [allProducts, activeCategory, search]);

  // ─── Cart ──────────────────────────────────────────────────────────────────
  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) {
        return prev.map(i => i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart(prev =>
      prev.map(i => i.product.id === productId ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i)
         .filter(i => i.quantity > 0)
    );
  };

  const subtotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const discountAmount = Math.min(discount, subtotal);
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = taxableAmount * VAT;
  const total = taxableAmount + taxAmount;

  // ─── Create sale ───────────────────────────────────────────────────────────
  const saleMutation = useMutation({
    mutationFn: () => apiClient.pos.createSale({
      items: cart.map(i => ({ product: i.product.id, quantity: i.quantity })),
      discount: discountAmount,
      payment_method: paymentMethod,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pos-summary'] });
      qc.invalidateQueries({ queryKey: ['pos-products'] });
      setSuccess(true);
      setTimeout(() => {
        setCart([]);
        setDiscount(0);
        setSuccess(false);
      }, 2000);
    },
    onError: () => toast.error('فشل إتمام البيع'),
  });

  const handleCheckout = () => {
    if (cart.length === 0) { toast.error('السلة فارغة'); return; }
    if (isGuest) { toast.info('وضع العرض — محاكاة بيع ناجح'); setSuccess(true); setTimeout(() => { setCart([]); setDiscount(0); setSuccess(false); }, 2000); return; }
    saleMutation.mutate();
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">نقطة البيع</h1>
        <p className="text-sm text-muted-foreground mt-0.5">بيع المنتجات والمكملات للأعضاء</p>
      </div>

      {/* Today summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-green-500/10 flex items-center justify-center">
            <TrendingUp size={18} className="text-green-600" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">مبيعات اليوم</p>
            <p className="text-lg font-bold text-foreground">{summary.today_revenue.toLocaleString('ar-SA')} ر.س</p>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
            <Package size={18} className="text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">عدد الفواتير</p>
            <p className="text-lg font-bold text-foreground">{summary.today_sales}</p>
          </div>
        </div>
      </div>

      <div className="flex gap-4 flex-col lg:flex-row">
        {/* ─── Products Panel ─────────────────────────────────── */}
        <div className="flex-1 space-y-3">
          {/* Search */}
          <div className="relative">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              dir="rtl"
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث عن منتج..."
              className="w-full rounded-xl border border-border bg-card pe-9 px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          {/* Category tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setActiveCategory(null)}
              className={`flex-shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${!activeCategory ? 'bg-primary text-primary-foreground' : 'bg-card border border-border text-muted-foreground hover:text-foreground'}`}
            >
              الكل
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id === activeCategory ? null : cat.id)}
                className={`flex-shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${activeCategory === cat.id ? 'bg-primary text-primary-foreground' : 'bg-card border border-border text-muted-foreground hover:text-foreground'}`}
              >
                {cat.icon && <span className="me-1">{cat.icon}</span>}{cat.name}
              </button>
            ))}
          </div>

          {/* Products grid */}
          {loadingProducts && !isGuest ? (
            <div className="flex justify-center py-12"><Loader2 size={28} className="animate-spin text-primary/60" /></div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {products.map(product => {
                const inCart = cart.find(i => i.product.id === product.id);
                const outOfStock = product.track_stock && product.stock === 0;
                return (
                  <button
                    key={product.id}
                    onClick={() => !outOfStock && addToCart(product)}
                    disabled={outOfStock}
                    className={`relative text-right rounded-xl border p-3 transition-all ${
                      outOfStock
                        ? 'border-border bg-muted/50 opacity-50 cursor-not-allowed'
                        : inCart
                          ? 'border-primary bg-primary/5 shadow-sm'
                          : 'border-border bg-card hover:border-primary/50 hover:shadow-sm'
                    }`}
                  >
                    {inCart && (
                      <span className="absolute top-2 left-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                        {inCart.quantity}
                      </span>
                    )}
                    <p className="text-xs font-semibold text-foreground truncate">{product.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{product.category_name}</p>
                    <p className="text-sm font-bold text-primary mt-1">{product.price} ر.س</p>
                    {product.track_stock && (
                      <p className={`text-[10px] mt-0.5 ${product.stock < 5 ? 'text-red-500' : 'text-muted-foreground'}`}>
                        {outOfStock ? 'نفد المخزون' : `المخزون: ${product.stock}`}
                      </p>
                    )}
                  </button>
                );
              })}
              {products.length === 0 && (
                <div className="col-span-full text-center py-12">
                  <Package size={32} className="mx-auto text-muted-foreground/40 mb-2" />
                  <p className="text-sm text-muted-foreground">لا توجد منتجات</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ─── Cart Panel ─────────────────────────────────── */}
        <div className="w-full lg:w-80 space-y-3 flex-shrink-0">
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ShoppingCart size={16} className="text-primary" />
              السلة ({cart.length} صنف)
            </h2>

            {cart.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">السلة فارغة</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {cart.map(item => (
                  <div key={item.product.id} className="flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground">{item.product.price} ر.س × {item.quantity}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => updateQty(item.product.id, -1)} className="h-6 w-6 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:bg-muted transition-colors">
                        <Minus size={10} />
                      </button>
                      <span className="text-xs font-bold w-4 text-center text-foreground">{item.quantity}</span>
                      <button onClick={() => updateQty(item.product.id, 1)} className="h-6 w-6 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:bg-muted transition-colors">
                        <Plus size={10} />
                      </button>
                      <button onClick={() => setCart(c => c.filter(i => i.product.id !== item.product.id))} className="h-6 w-6 rounded-full flex items-center justify-center text-destructive hover:bg-destructive/10 transition-colors">
                        <Trash2 size={10} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Discount */}
            {cart.length > 0 && (
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">خصم (ر.س)</label>
                <input
                  type="number"
                  min={0}
                  max={subtotal}
                  value={discount || ''}
                  onChange={e => setDiscount(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  placeholder="0"
                />
              </div>
            )}

            {/* Totals */}
            {cart.length > 0 && (
              <div className="space-y-1 border-t border-border pt-3">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>المجموع الفرعي</span>
                  <span>{subtotal.toFixed(2)} ر.س</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-xs text-green-600">
                    <span>خصم</span>
                    <span>-{discountAmount.toFixed(2)} ر.س</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>ضريبة القيمة المضافة 15%</span>
                  <span>{taxAmount.toFixed(2)} ر.س</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-foreground border-t border-border pt-1 mt-1">
                  <span>الإجمالي</span>
                  <span>{total.toFixed(2)} ر.س</span>
                </div>
              </div>
            )}

            {/* Payment method */}
            <div className="grid grid-cols-3 gap-1.5">
              {PAYMENT_METHODS.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setPaymentMethod(key)}
                  className={`flex flex-col items-center gap-1 rounded-lg border py-2 text-[11px] font-medium transition-colors ${
                    paymentMethod === key ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:border-primary/40'
                  }`}
                >
                  <Icon size={14} />
                  {label}
                </button>
              ))}
            </div>

            {/* Checkout button */}
            <button
              onClick={handleCheckout}
              disabled={cart.length === 0 || saleMutation.isPending || success}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              {success ? (
                <><CheckCircle size={16} /> تم البيع بنجاح!</>
              ) : saleMutation.isPending ? (
                <><Loader2 size={16} className="animate-spin" /> معالجة...</>
              ) : (
                <><ShoppingCart size={16} /> إتمام البيع — {total.toFixed(2)} ر.س</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
