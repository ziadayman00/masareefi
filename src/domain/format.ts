import { CURRENCIES, DAYS, MONTHS } from './defaults';
import type { CurrencyCode } from './types';

/* ---------- أرقام ---------- */

const NF = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const NF0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** 12345 (قرش) -> "123.45" */
export function fmt(minor: number): string {
  /* الجنيه بالكامل، بدون كسور — زي التصميم المعتمد */
  return NF0.format(Math.round((Number(minor) || 0) / 100));
}

/** للأعداد: عمليات، تصنيفات، أهداف */
export function fmtCount(n: number): string {
  return NF0.format(Number(n) || 0);
}

/** للمدخلات: 1250 بدل 1250.00 */
export function fmtInput(minor: number): string {
  const v = (Number(minor) || 0) / 100;
  return String(v % 1 === 0 ? v : v.toFixed(2));
}

/** "أرقام عربية (٠١٢)" أو فواصل -> أرقام لاتينية */
export function normalizeDigits(input: string): string {
  return String(input)
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06F0))
    .replace(/[،,]/g, '.');
}

/** "120.50" -> 12050 (قرش)، أو null لو مفيش رقم صالح */
export function toMinor(input: string): number | null {
  let s = normalizeDigits(input).replace(/[^\d.]/g, '');
  if (!s || s === '.') return null;
  const parts = s.split('.');
  if (parts.length > 2) s = parts[0] + '.' + parts.slice(1).join('');
  const n = parseFloat(s);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

export function curSym(code: CurrencyCode): string {
  return CURRENCIES[code]?.sym ?? 'ج.م';
}

/** جمع عربي بسيط: 1 -> "عملية واحدة"، 2 -> "عمليتين"، 7 -> "7 عمليات" */
export function arCount(n: number, one: string, two: string, many: string): string {
  if (n === 1) return one;
  if (n === 2) return two;
  return `${fmtCount(n)} ${many}`;
}

export function numClass(text: string): 'long' | 'xlong' | '' {
  if (text.length >= 14) return 'xlong';
  if (text.length >= 10) return 'long';
  return '';
}

/* ---------- تواريخ ---------- */

export function pad2(n: number): string {
  return (n < 10 ? '0' : '') + n;
}

export function isoOf(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parseISO(s: string): Date {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function todayISO(now: Date = new Date()): string {
  return isoOf(now);
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-');
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

export function dayLabel(isoDate: string): string {
  const d = parseISO(isoDate);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

export function clamp(n: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, n));
}
