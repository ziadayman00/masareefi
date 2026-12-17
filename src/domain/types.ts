/**
 * أنواع البيانات الأساسية.
 * المبالغ كلها بالقرش (عدد صحيح) عشان الجمع ميعملش كسور غريبة.
 */

export type TxType = 'expense' | 'income';

export interface Category {
  id: string;
  name: string;
  kind: TxType;
  archived: boolean;
}

export interface Transaction {
  id: string;
  type: TxType;
  /** بالقروش */
  amount: number;
  categoryId: string;
  note: string;
  /** YYYY-MM-DD */
  date: string;
  goalId: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface Goal {
  id: string;
  name: string;
  /** بالقروش، 0 يعني من غير مبلغ مستهدف */
  target: number;
  createdAt: string;
  archived: boolean;
}

/** تذكير شهري بعملية؛ لا ينشئ معاملة إلا بعد مراجعة المستخدم. */
export interface RecurringTransaction {
  id: string;
  title: string;
  type: TxType;
  /** بالقروش */
  amount: number;
  categoryId: string;
  dayOfMonth: number;
  hour: number;
  enabled: boolean;
  createdAt: string;
}

export type CurrencyCode = 'EGP' | 'SAR' | 'AED' | 'USD' | 'EUR';

export type ThemePref = 'auto' | 'light' | 'dark';

export interface Settings {
  sound: boolean;
  /** 0 لـ 1 */
  volume: number;
  currency: CurrencyCode;
  /** يوم بداية الشهر، من 1 لـ 28 */
  monthStart: number;
}

/** ميزانيات كل شهر لوحده: { '2026-12': { 'c-akl': 40000 } } */
export type Budgets = Record<string, Record<string, number>>;

export interface AppState {
  version: number;
  createdAt: string;
  updatedAt: string;
  categories: Category[];
  transactions: Transaction[];
  budgets: Budgets;
  goals: Goal[];
  recurringTransactions: RecurringTransaction[];
  jameyas: Jameya[];
  theme: ThemePref;
  settings: Settings;
  lastExportAt: string | null;
}

/** جمعية دوّارة: أعضاء بالترتيب، قسط شهري، وأول شهر. */
export interface Jameya {
  id: string;
  name: string;
  members: string[];
  installment: number;
  startMonth: string;
  myIndex: number;
  createdAt: string;
}

export type TabId = 'home' | 'tx' | 'budget' | 'goals';
