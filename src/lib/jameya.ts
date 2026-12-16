/**
 * منطق الجمعية (الحصّالة الدوّارة): الحساب كله هنا بعيد عن الواجهة،
 * عشان الشاشة تبقى عرض للأرقام مش مصدرها.
 */

export type Jameya = {
  id: string;
  name: string;
  /** أعضاء بالترتيب = ترتيب الأدوار. أول واحد بياخد الشهر الأول. */
  members: string[];
  /** القسط الشهري لكل عضو */
  installment: number;
  /** أول شهر في الجمعية، 'YYYY-MM' */
  startMonth: string;
  /** مكان صاحب التطبيق في ترتيب الأدوار (0 = أول واحد) */
  myIndex: number;
};

export type JameyaStatus = {
  /** إجمالي اللي بيتلم كل شهر = القسط × عدد الأعضاء */
  pot: number;
  /** الشهر اللي دوري فيه، 'YYYY-MM' */
  myTurnMonth: string;
  /** مين دوره الشهر الحالي (0-based)، أو null لو الجمعية خلصت */
  holderThisMonth: number | null;
  /** عدد الأقساط اللي اتدفعت قبل الشهر الحالي */
  paidCount: number;
  /** إجمالي المتبقي عليّا */
  remainingForMe: number;
  /** الشهر اللي عليه القسط الجاي، أو null لو خلصت */
  nextDueMonth: string | null;
  /** خلصت كل الأدوار */
  done: boolean;
  /** دوري الشهر ده */
  myTurnNow: boolean;
};

const pad = (n: number) => String(n).padStart(2, '0');

/** 'YYYY-MM' بعد إضافة شهور */
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

/** عدد الشهور من a لـ b (سالب لو b قبل a) */
export function monthsBetween(a: string, b: string): number {
  const [ay, am] = a.split('-').map(Number);
  const [by, bm] = b.split('-').map(Number);
  return by * 12 + bm - (ay * 12 + am);
}

export function validate(j: Jameya): string[] {
  const errors: string[] = [];
  if (j.members.length < 2) errors.push('الجمعية محتاجة عضوين على الأقل');
  if (new Set(j.members).size !== j.members.length) errors.push('فيه عضو متكرر');
  if (!(j.installment > 0)) errors.push('القسط لازم يكون أكبر من صفر');
  if (j.myIndex < 0 || j.myIndex >= j.members.length) errors.push('دوري بره ترتيب الأعضاء');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(j.startMonth)) errors.push('شهر البداية لازم يكون YYYY-MM');
  return errors;
}

export function pot(j: Jameya): number {
  return j.installment * j.members.length;
}

/** الشهر اللي فيه دور عضو معيّن */
export function turnMonth(j: Jameya, index: number): string {
  return addMonths(j.startMonth, index);
}

/**
 * حالة الجمعية في شهر معيّن.
 * القسط بيتدفع كل شهر من أول شهر لحد آخر دور، فالعدد الكلي = عدد الأعضاء.
 */
export function status(j: Jameya, currentMonth: string): JameyaStatus {
  const n = j.members.length;
  const elapsed = monthsBetween(j.startMonth, currentMonth);
  // قسط الشهر الحالي محسوب مدفوع من أول الشهر، زي ما الشاشة بتوري
  const paidCount = Math.min(Math.max(elapsed + 1, 0), n);
  const done = elapsed >= n;
  const holderThisMonth = elapsed >= 0 && elapsed < n ? elapsed : null;
  const nextDueIndex = elapsed + 1;
  return {
    pot: pot(j),
    myTurnMonth: turnMonth(j, j.myIndex),
    holderThisMonth,
    paidCount,
    remainingForMe: Math.max(0, n - paidCount) * j.installment,
    nextDueMonth: nextDueIndex >= n ? null : addMonths(j.startMonth, Math.max(nextDueIndex, 0)),
    done,
    myTurnNow: !done && holderThisMonth === j.myIndex,
  };
}

/** شكل الأرقام اللي بيتكتب في الواجهة: 1,000 */
export function money(n: number): string {
  return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
}
