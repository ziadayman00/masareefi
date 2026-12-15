import { MONTHS } from './defaults';
import { parseISO, pad2, todayISO } from './format';

export { shiftMonth } from './format';

/**
 * الشهر المالي ممكن يبدأ في يوم غير أول الشهر (مثلاً المرتب يوم 25).
 * الدالة دي بترجع مفتاح الشهر اللي التاريخ بيتبع له، بالشكل YYYY-MM.
 */
export function periodOf(isoDate: string, monthStart: number): string {
  const d = parseISO(isoDate);
  if (!monthStart || monthStart <= 1) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  }
  if (d.getDate() >= monthStart) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  }
  const p = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  return `${p.getFullYear()}-${pad2(p.getMonth() + 1)}`;
}

export function thisPeriod(monthStart: number, now: Date = new Date()): string {
  return periodOf(todayISO(now), monthStart);
}

/** "25 نوفمبر — 24 ديسمبر" أو اسم الشهر لو البداية يوم 1 */
export function periodRangeLabel(key: string, monthStart: number): string {
  if (!monthStart || monthStart <= 1) {
    const [y, m] = key.split('-');
    return `${MONTHS[Number(m) - 1]} ${y}`;
  }
  const [y, m] = key.split('-').map(Number);
  const from = new Date(y, m - 1, monthStart);
  const to = new Date(y, m, monthStart - 1);
  return `${from.getDate()} ${MONTHS[from.getMonth()]} — ${to.getDate()} ${MONTHS[to.getMonth()]}`;
}
