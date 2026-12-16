import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, defaultState, fallbackCategory, newId } from './defaults';
import { todayISO } from './format';
import type {
  AppState, Budgets, Category, CurrencyCode, Goal, Settings, ThemePref, Transaction, TxType,
} from './types';

/**
 * التخزين: كل حاجة على الجهاز في AsyncStorage.
 * بنحتفظ بنسخة من آخر حالة سليمة (prev) قبل كل حفظ، فلو الملف اتلف
 * بنرجع خطوة واحدة بدل ما نبدأ من الصفر.
 */
export const STORE_KEY = 'masareefi.v3';
export const BACKUP_KEY = 'masareefi.v3.prev';
export const CORRUPT_KEY = 'masareefi.v3.corrupt';

function normalizeSettings(raw: unknown): Settings {
  const out: Settings = { ...DEFAULT_SETTINGS };
  if (raw && typeof raw === 'object') {
    const r = raw as Record<string, unknown>;
    if (typeof r.sound === 'boolean') out.sound = r.sound;
    const v = Number(r.volume);
    if (Number.isFinite(v)) out.volume = Math.min(1, Math.max(0, v));
    const codes: CurrencyCode[] = ['EGP', 'SAR', 'AED', 'USD', 'EUR'];
    if (typeof r.currency === 'string' && codes.includes(r.currency as CurrencyCode)) {
      out.currency = r.currency as CurrencyCode;
    }
    const ms = Math.round(Number(r.monthStart));
    if (Number.isFinite(ms) && ms >= 1 && ms <= 28) out.monthStart = ms;
  }
  return out;
}

/**
 * بترجع حالة سليمة أو null. بتستخدم في التحميل وفي الاستيراد،
 * وبتقبل ملفات النسخة القديمة (الويب) كمان.
 */
export function normalizeState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.transactions) || !Array.isArray(r.categories)) return null;

  const out: AppState = {
    version: 3,
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
    categories: [],
    transactions: [],
    budgets: {},
    goals: [],
    jameyas: [],
    theme: r.theme === 'light' || r.theme === 'dark' ? (r.theme as ThemePref) : 'auto',
    settings: normalizeSettings(r.settings),
    lastExportAt: typeof r.lastExportAt === 'string' ? r.lastExportAt : null,
  };

  const seen = new Set<string>();
  for (const c of r.categories as Category[]) {
    if (!c || !c.id || !c.name || seen.has(String(c.id))) continue;
    seen.add(String(c.id));
    out.categories.push({
      id: String(c.id),
      name: String(c.name),
      kind: c.kind === 'income' ? 'income' : 'expense',
      archived: Boolean(c.archived),
    });
  }
  if (out.categories.length === 0) return null;

  const byId = new Map(out.categories.map((c) => [c.id, c]));

  for (const t of r.transactions as Transaction[]) {
    if (!t) continue;
    const type: TxType = t.type === 'income' ? 'income' : 'expense';
    const amount = Math.round(Number(t.amount));
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(t.date)) ? String(t.date) : todayISO();
    let categoryId = String(t.categoryId ?? '');
    if (!byId.has(categoryId)) {
      let fallback = fallbackCategory(out.categories, type);
      if (!fallback) {
        fallback = { id: `c-restored-${type}`, name: 'أخرى', kind: type, archived: false };
        out.categories.push(fallback);
        byId.set(fallback.id, fallback);
      }
      categoryId = fallback.id;
    }
    out.transactions.push({
      id: t.id ? String(t.id) : newId(),
      type,
      amount,
      categoryId,
      note: t.note ? String(t.note) : '',
      date,
      goalId: t.goalId ? String(t.goalId) : null,
      createdAt: t.createdAt ?? new Date().toISOString(),
      updatedAt: t.updatedAt ?? null,
    });
  }

  if (r.budgets && typeof r.budgets === 'object') {
    const budgets: Budgets = {};
    for (const [month, value] of Object.entries(r.budgets as Record<string, unknown>)) {
      if (!/^\d{4}-\d{2}$/.test(month) || !value || typeof value !== 'object') continue;
      const clean: Record<string, number> = {};
      for (const [cid, v] of Object.entries(value as Record<string, unknown>)) {
        const n = Math.round(Number(v));
        if (byId.has(cid) && Number.isFinite(n) && n >= 0) clean[cid] = n;
      }
      if (Object.keys(clean).length) budgets[month] = clean;
    }
    out.budgets = budgets;
  }

  if (Array.isArray(r.goals)) {
    for (const g of r.goals as Goal[]) {
      if (!g || !g.name) continue;
      const target = Math.round(Number(g.target));
      out.goals.push({
        id: g.id ? String(g.id) : newId(),
        name: String(g.name),
        target: Number.isFinite(target) && target > 0 ? target : 0,
        createdAt: g.createdAt ?? new Date().toISOString(),
        archived: Boolean(g.archived),
      });
    }
  }

  return out;
}

export interface LoadResult {
  state: AppState;
  warning: string | null;
}

/** بيقرا من الجهاز. لو الملف تالف بيرجع لآخر نسخة سليمة. */
export async function loadState(): Promise<LoadResult> {
  const raw = await AsyncStorage.getItem(STORE_KEY);
  if (!raw) {
    const fresh = defaultState();
    await AsyncStorage.setItem(STORE_KEY, JSON.stringify(fresh));
    return { state: fresh, warning: null };
  }

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }

  const clean = normalizeState(parsed);
  if (clean) return { state: clean, warning: null };

  await AsyncStorage.setItem(CORRUPT_KEY, raw);
  const bak = await AsyncStorage.getItem(BACKUP_KEY);
  if (bak) {
    let parsedBak: unknown = null;
    try {
      parsedBak = JSON.parse(bak);
    } catch {
      parsedBak = null;
    }
    const cleanBak = normalizeState(parsedBak);
    if (cleanBak) {
      return {
        state: cleanBak,
        warning: 'الملف الأساسي كان تالف، فرجّعنا آخر نسخة سليمة. راجع الأرقام وصدّر نسخة.',
      };
    }
  }
  return {
    state: defaultState(),
    warning: 'الملف اللي على الجهاز كان تالف ومقدرناش نقراه. بدأنا من جديد، والملف القديم اتحفظ.',
  };
}

/** بيحفظ. بيرجع false لو التخزين رفض (مساحة أو صلاحيات). */
export async function saveState(state: AppState): Promise<boolean> {
  const next: AppState = { ...state, updatedAt: new Date().toISOString() };
  try {
    const prev = await AsyncStorage.getItem(STORE_KEY);
    await AsyncStorage.setItem(STORE_KEY, JSON.stringify(next));
    if (prev) await AsyncStorage.setItem(BACKUP_KEY, prev);
    return true;
  } catch {
    return false;
  }
}

/* ---------- النسخة الاحتياطية ---------- */

export interface BackupFile {
  app: 'masareefi';
  version: number;
  exportedAt: string;
  counts: { transactions: number; categories: number; goals: number };
  data: AppState;
}

export function buildBackup(state: AppState, now: string = new Date().toISOString()): BackupFile {
  return {
    app: 'masareefi',
    version: 3,
    exportedAt: now,
    counts: {
      transactions: state.transactions.length,
      categories: state.categories.length,
      goals: state.goals.length,
    },
    data: { ...state, lastExportAt: now },
  };
}

/** بيقرا ملف نسخة احتياطية (سواء من التطبيق ده أو من نسخة الويب القديمة) */
export function parseBackup(text: string): AppState | null {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const maybe = parsed as { data?: unknown };
  return normalizeState(maybe.data ?? parsed);
}
