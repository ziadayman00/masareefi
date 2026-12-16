/**
 * عدد أيام الشهر المالي: كام يوم، كام عدّى، وكام فاضل.
 * بتتحسب من بداية الشهر المالي نفسه (مش أول الشهر الميلادي) عشان
 * «باقي أيام» يبقى رقم صادق لو المستخدم بيبدأ شهره يوم 25.
 */
export interface DaysInfo {
  total: number;
  elapsed: number;
  left: number;
  isPast: boolean;
  isFuture: boolean;
}

const DAY = 86400000;

export function periodDays(key: string, monthStart: number, now: Date = new Date()): DaysInfo {
  const [y, m] = key.split('-').map(Number);
  const start = !monthStart || monthStart <= 1
    ? new Date(y, m - 1, 1)
    : new Date(y, m - 1, monthStart);
  const end = !monthStart || monthStart <= 1
    ? new Date(y, m, 0)
    : new Date(y, m, monthStart - 1);

  const total = Math.round((end.getTime() - start.getTime()) / DAY) + 1;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const isPast = today.getTime() > end.getTime();
  const isFuture = today.getTime() < start.getTime();
  const elapsedRaw = Math.round((today.getTime() - start.getTime()) / DAY) + 1;
  const elapsed = isPast ? total : isFuture ? 0 : Math.max(0, Math.min(total, elapsedRaw));

  return { total, elapsed, left: Math.max(0, total - elapsed), isPast, isFuture };
}
