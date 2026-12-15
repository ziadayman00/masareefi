import type { AppState, Transaction } from './types';
import { periodOf } from './period';

export interface Totals {
  income: number;
  expense: number;
  net: number;
}

export function totals(list: Transaction[]): Totals {
  let income = 0;
  let expense = 0;
  for (const t of list) {
    if (t.type === 'income') income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, net: income - expense };
}

/** كل عمليات شهر معيّن، الأحدث الأول */
export function txsOfPeriod(state: AppState, period: string): Transaction[] {
  return state.transactions
    .filter((t) => periodOf(t.date, state.settings.monthStart) === period)
    .sort((a, b) => {
      if (a.date === b.date) return a.createdAt < b.createdAt ? 1 : -1;
      return a.date < b.date ? 1 : -1;
    });
}

/** إجمالي المصروف لكل تصنيف في شهر */
export function spentByCategory(state: AppState, period: string): Record<string, number> {
  const map: Record<string, number> = {};
  for (const t of txsOfPeriod(state, period)) {
    if (t.type !== 'expense') continue;
    map[t.categoryId] = (map[t.categoryId] ?? 0) + t.amount;
  }
  return map;
}

export function budgetsOf(state: AppState, period: string): Record<string, number> {
  return state.budgets[period] ?? {};
}

/** اللي اتحوّش في هدف = إيداعاته ناقص المسحوب منه */
export function goalSaved(state: AppState, goalId: string): number {
  let saved = 0;
  for (const t of state.transactions) {
    if (t.goalId !== goalId) continue;
    saved += t.type === 'expense' ? t.amount : -t.amount;
  }
  return saved;
}

export function categoryName(state: AppState, id: string): string {
  return state.categories.find((c) => c.id === id)?.name ?? 'بدون تصنيف';
}

export function activeCategories(state: AppState, kind?: 'expense' | 'income') {
  return state.categories.filter((c) => !c.archived && (!kind || c.kind === kind));
}

/** أول تصنيف متاح للنوع ده، بيستخدم كافتراضي في النماذج */
export function firstCategoryId(state: AppState, kind: 'expense' | 'income'): string | null {
  return activeCategories(state, kind)[0]?.id ?? null;
}

/** تصنيف التحويش لو موجود، وإلا أول تصنيف مصروف */
export function savingsCategoryId(state: AppState): string | null {
  const cats = activeCategories(state, 'expense');
  return cats.find((c) => c.name === 'تحويش')?.id ?? cats[0]?.id ?? null;
}
