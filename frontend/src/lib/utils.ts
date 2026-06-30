import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ── Memoised Intl instances — avoid constructor overhead on every call ────────
const _currencyFmts = new Map<string, Intl.NumberFormat>();
export function formatCurrency(amount: number, currency = 'SAR', locale = 'ar-SA') {
  const key = `${locale}::${currency}`;
  if (!_currencyFmts.has(key)) {
    _currencyFmts.set(key, new Intl.NumberFormat(locale, { style: 'currency', currency }));
  }
  return _currencyFmts.get(key)!.format(amount);
}

const _dateFmts = new Map<string, Intl.DateTimeFormat>();
export function formatDate(date: string | Date, locale = 'ar-SA') {
  if (!_dateFmts.has(locale)) {
    _dateFmts.set(locale, new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' }));
  }
  const d = typeof date === 'string' ? new Date(date) : date;
  return _dateFmts.get(locale)!.format(d);
}

export function getInitials(name: string | null | undefined) {
  if (!name) return '?';
  const parts = name.split(' ');
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
}

export function hexToHsl(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}
