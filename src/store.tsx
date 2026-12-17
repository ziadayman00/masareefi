import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import { playCue } from './audio';
import { haptic } from './haptics';
import type { Cue } from './audio';
import { defaultState, newId } from './domain/defaults';
import { loadState, saveState } from './domain/storage';
import type {
  AppState, Category, Goal, Jameya, RecurringTransaction, Settings, ThemePref, Transaction, TxType,
} from './domain/types';

/**
 * المتجر: الحالة + كل التعديلات في مكان واحد.
 * كل تعديل بيعدي على commit، وcommit بيحفظ على الجهاز فورًا،
 * فمفيش تغيير بيضيع لو التطبيق اتقفل.
 */

type NewTx = Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>;

interface Store {
  state: AppState;
  ready: boolean;
  storageOk: boolean;
  warning: string | null;
  /** رسالة قصيرة بتظهر في سطر الهيدر بدل التوست */
  status: string | null;
  showStatus: (msg: string) => void;
  clearStatus: () => void;
  play: (cue: Cue) => void;

  setTheme: (pref: ThemePref) => void;
  updateSettings: (patch: Partial<Settings>) => void;

  addJameya: (j: Omit<Jameya, 'id' | 'createdAt'>) => void;
  removeJameya: (id: string) => void;

  addRecurringTransaction: (rule: Omit<RecurringTransaction, 'id' | 'createdAt'>) => string;
  updateRecurringTransaction: (id: string, patch: Partial<Omit<RecurringTransaction, 'id' | 'createdAt'>>) => void;
  removeRecurringTransaction: (id: string) => void;

  addTransaction: (tx: NewTx) => Transaction;
  updateTransaction: (id: string, patch: Partial<NewTx>) => void;
  removeTransaction: (id: string) => void;

  setBudget: (period: string, categoryId: string, minor: number) => void;
  copyBudget: (period: string, fromPeriod: string) => void;

  addGoal: (name: string, target: number) => void;
  updateGoal: (id: string, patch: Partial<Pick<Goal, 'name' | 'target'>>) => void;
  removeGoal: (id: string) => void;

  addCategory: (name: string, kind: TxType) => boolean;
  renameCategory: (id: string, name: string) => boolean;
  toggleCategoryArchived: (id: string) => void;

  replaceState: (next: AppState) => void;
  markExported: (at: string) => void;
  wipe: () => void;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(defaultState);
  const [ready, setReady] = useState(false);
  const [storageOk, setStorageOk] = useState(true);
  const [warning, setWarning] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ---------- تحميل أول مرة ---------- */
  useEffect(() => {
    let alive = true;
    loadState()
      .then((res) => {
        if (!alive) return;
        setState(res.state);
        setWarning(res.warning);
        setReady(true);
      })
      .catch(() => {
        if (!alive) return;
        setReady(true);
        setStorageOk(false);
        setWarning('مقدرناش نقرا البيانات من الجهاز. ابدأ من جديد وصدّر نسخة.');
      });
    return () => {
      alive = false;
    };
  }, []);

  /* ---------- حفظ ---------- */
  const commit = useCallback((next: AppState) => {
    setState(next);
    saveState(next)
      .then((ok) => setStorageOk(ok))
      .catch(() => setStorageOk(false));
  }, []);

  const update = useCallback(
    (fn: (prev: AppState) => AppState) => {
      setState((prev) => {
        const next = fn(prev);
        saveState(next)
          .then((ok) => setStorageOk(ok))
          .catch(() => setStorageOk(false));
        return next;
      });
    },
    [],
  );

  /* ---------- رسالة الحالة ---------- */
  const clearStatus = useCallback(() => {
    if (statusTimer.current) clearTimeout(statusTimer.current);
    statusTimer.current = null;
    setStatus(null);
  }, []);

  const showStatus = useCallback((msg: string) => {
    if (statusTimer.current) clearTimeout(statusTimer.current);
    setStatus(msg);
    statusTimer.current = setTimeout(() => {
      statusTimer.current = null;
      setStatus(null);
    }, 2400);
  }, []);

  useEffect(() => () => {
    if (statusTimer.current) clearTimeout(statusTimer.current);
  }, []);

  const play = useCallback(
    (cue: Cue) => {
      playCue(cue, { enabled: state.settings.sound, volume: state.settings.volume });
      /* الهابتك مربوط بنفس المعنى اللي الصوت بيقول عليه، مش بكل لمسة */
      if (cue === 'save') haptic.success();
      else if (cue === 'error') haptic.error();
      else if (cue === 'nav') haptic.select();
    },
    [state.settings.sound, state.settings.volume],
  );

  /* ---------- إعدادات ---------- */
  const setTheme = useCallback((pref: ThemePref) => {
    update((prev) => ({ ...prev, theme: pref }));
  }, [update]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    update((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, [update]);

  /* ---------- العمليات ---------- */
  const addTransaction = useCallback((tx: NewTx): Transaction => {
    const created: Transaction = {
      ...tx,
      id: newId(),
      createdAt: new Date().toISOString(),
      updatedAt: null,
    };
    update((prev) => ({ ...prev, transactions: [...prev.transactions, created] }));
    return created;
  }, [update]);

  const updateTransaction = useCallback((id: string, patch: Partial<NewTx>) => {
    update((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t,
      ),
    }));
  }, [update]);

  const removeTransaction = useCallback((id: string) => {
    update((prev) => ({ ...prev, transactions: prev.transactions.filter((t) => t.id !== id) }));
  }, [update]);

  /* ---------- الميزانية ---------- */
  const setBudget = useCallback((period: string, categoryId: string, minor: number) => {
    update((prev) => {
      const month = { ...(prev.budgets[period] ?? {}) };
      if (minor > 0) month[categoryId] = minor;
      else delete month[categoryId];
      const budgets = { ...prev.budgets };
      if (Object.keys(month).length) budgets[period] = month;
      else delete budgets[period];
      return { ...prev, budgets };
    });
  }, [update]);

  const copyBudget = useCallback((period: string, fromPeriod: string) => {
    update((prev) => {
      const source = prev.budgets[fromPeriod];
      if (!source) return prev;
      return {
        ...prev,
        budgets: { ...prev.budgets, [period]: { ...source, ...(prev.budgets[period] ?? {}) } },
      };
    });
  }, [update]);

  /* ---------- الأهداف ---------- */
  const addGoal = useCallback((name: string, target: number) => {
    update((prev) => ({
      ...prev,
      goals: [...prev.goals, { id: newId(), name, target, createdAt: new Date().toISOString(), archived: false }],
    }));
  }, [update]);

  const updateGoal = useCallback((id: string, patch: Partial<Pick<Goal, 'name' | 'target'>>) => {
    update((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }));
  }, [update]);

  const removeGoal = useCallback((id: string) => {
    update((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }));
  }, [update]);

  /* ---------- الجمعيات ---------- */
  const addJameya = useCallback((j: Omit<Jameya, 'id' | 'createdAt'>) => {
    update((prev) => ({
      ...prev,
      jameyas: [...(prev.jameyas ?? []), { ...j, id: newId(), createdAt: new Date().toISOString() }],
    }));
  }, [update]);

  const removeJameya = useCallback((id: string) => {
    update((prev) => ({ ...prev, jameyas: (prev.jameyas ?? []).filter((x) => x.id !== id) }));
  }, [update]);

  /* ---------- التذكيرات الشهرية ---------- */
  const addRecurringTransaction = useCallback((rule: Omit<RecurringTransaction, 'id' | 'createdAt'>) => {
    const id = newId();
    update((prev) => ({
      ...prev,
      recurringTransactions: [...(prev.recurringTransactions ?? []), { ...rule, id, createdAt: new Date().toISOString() }],
    }));
    return id;
  }, [update]);

  const updateRecurringTransaction = useCallback((id: string, patch: Partial<Omit<RecurringTransaction, 'id' | 'createdAt'>>) => {
    update((prev) => ({
      ...prev,
      recurringTransactions: (prev.recurringTransactions ?? []).map((rule) =>
        rule.id === id ? { ...rule, ...patch } : rule,
      ),
    }));
  }, [update]);

  const removeRecurringTransaction = useCallback((id: string) => {
    update((prev) => ({
      ...prev,
      recurringTransactions: (prev.recurringTransactions ?? []).filter((rule) => rule.id !== id),
    }));
  }, [update]);

  /* ---------- التصنيفات ---------- */
  const addCategory = useCallback((name: string, kind: TxType): boolean => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    let ok = true;
    update((prev) => {
      const dupe = prev.categories.some((c) => c.kind === kind && c.name === trimmed);
      if (dupe) {
        ok = false;
        return prev;
      }
      const cat: Category = { id: newId(), name: trimmed, kind, archived: false };
      return { ...prev, categories: [...prev.categories, cat] };
    });
    return ok;
  }, [update]);

  const renameCategory = useCallback((id: string, name: string): boolean => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    let ok = true;
    update((prev) => {
      const target = prev.categories.find((c) => c.id === id);
      if (!target) return prev;
      const dupe = prev.categories.some(
        (c) => c.id !== id && c.kind === target.kind && c.name === trimmed,
      );
      if (dupe) {
        ok = false;
        return prev;
      }
      return {
        ...prev,
        categories: prev.categories.map((c) => (c.id === id ? { ...c, name: trimmed } : c)),
      };
    });
    return ok;
  }, [update]);

  const toggleCategoryArchived = useCallback((id: string) => {
    update((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === id ? { ...c, archived: !c.archived } : c)),
    }));
  }, [update]);

  /* ---------- استيراد ومسح ---------- */
  const replaceState = useCallback((next: AppState) => {
    commit(next);
  }, [commit]);

  const markExported = useCallback((at: string) => {
    update((prev) => ({ ...prev, lastExportAt: at }));
  }, [update]);

  const wipe = useCallback(() => {
    setState((prev) => {
      const fresh = defaultState();
      // بنحتفظ بالإعدادات وآخر تصدير: المستخدم مسح بيانات مش تفضيلات
      const next: AppState = { ...fresh, settings: prev.settings, lastExportAt: prev.lastExportAt };
      saveState(next).catch(() => setStorageOk(false));
      return next;
    });
  }, []);

  const value = useMemo<Store>(() => ({
    state, ready, storageOk, warning, status,
    showStatus, clearStatus, play,
    setTheme, updateSettings,
    addJameya, removeJameya,
    addRecurringTransaction, updateRecurringTransaction, removeRecurringTransaction,
    addTransaction, updateTransaction, removeTransaction,
    setBudget, copyBudget,
    addGoal, updateGoal, removeGoal,
    addCategory, renameCategory, toggleCategoryArchived,
    replaceState, markExported, wipe,
  }), [
    state, ready, storageOk, warning, status,
    showStatus, clearStatus, play,
    setTheme, updateSettings,
    addRecurringTransaction, updateRecurringTransaction, removeRecurringTransaction,
    addTransaction, updateTransaction, removeTransaction,
    setBudget, copyBudget,
    addGoal, updateGoal, removeGoal,
    addCategory, renameCategory, toggleCategoryArchived,
    replaceState, markExported, wipe,
  ]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore لازم يبقى جوه StoreProvider');
  return store;
}
