import type { AppState, Category, CurrencyCode, Settings, TxType } from './types';

export const APP_VERSION = '1.1.0';

export const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

export const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export const CURRENCIES: Record<CurrencyCode, { sym: string; name: string }> = {
  EGP: { sym: 'ج.م', name: 'جنيه مصري' },
  SAR: { sym: 'ر.س', name: 'ريال سعودي' },
  AED: { sym: 'د.إ', name: 'درهم إماراتي' },
  USD: { sym: '$', name: 'دولار أمريكي' },
  EUR: { sym: '€', name: 'يورو' },
};

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  volume: 0.35,
  currency: 'EGP',
  monthStart: 1,
};

/** التصنيفات اللي التطبيق بيبدأ بيها. */
export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'c-mowaslat', name: 'مواصلات', kind: 'expense', archived: false },
  { id: 'c-akl', name: 'أكل', kind: 'expense', archived: false },
  { id: 'c-beit', name: 'بيت', kind: 'expense', archived: false },
  { id: 'c-mobile', name: 'موبايل ونت', kind: 'expense', archived: false },
  { id: 'c-shakhsi', name: 'شخصي', kind: 'expense', archived: false },
  { id: 'c-tahweesh', name: 'تحويش', kind: 'expense', archived: false },
  { id: 'c-okhra', name: 'أخرى', kind: 'expense', archived: false },
  { id: 'c-salary', name: 'راتب', kind: 'income', archived: false },
  { id: 'c-freelance', name: 'شغل حر', kind: 'income', archived: false },
  { id: 'c-inc-okhra', name: 'دخل تاني', kind: 'income', archived: false },
];

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function defaultState(now: string = new Date().toISOString()): AppState {
  return {
    version: 4,
    createdAt: now,
    updatedAt: now,
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions: [],
    budgets: {},
    goals: [],
    recurringTransactions: [],
    jameyas: [],
    theme: 'auto',
    settings: { ...DEFAULT_SETTINGS },
    lastExportAt: null,
  };
}

/** تصنيفين دخل بيتحولوا لتصنيف المصروف لو الملف جاي من نسخة قديمة. */
export function fallbackCategory(categories: Category[], type: TxType): Category | null {
  const wanted = type === 'income' ? ['دخل تاني', 'أخرى'] : ['أخرى'];
  for (const name of wanted) {
    const hit = categories.find((c) => c.kind === type && c.name === name);
    if (hit) return hit;
  }
  return categories.find((c) => c.kind === type) ?? null;
}
