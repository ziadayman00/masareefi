import { arCount, fmt, fmtInput, numClass, toMinor } from '../src/domain/format';
import { periodOf, periodRangeLabel, thisPeriod } from '../src/domain/period';
import { buildBackup, normalizeState, parseBackup } from '../src/domain/storage';
import { defaultState } from '../src/domain/defaults';
import { goalSaved, spentByCategory, totals, txsOfPeriod } from '../src/domain/selectors';
import type { AppState, Transaction } from '../src/domain/types';

function tx(over: Partial<Transaction> = {}): Transaction {
  return {
    id: Math.random().toString(36).slice(2),
    type: 'expense',
    amount: 10000,
    categoryId: 'c-akl',
    note: '',
    date: '2026-12-05',
    goalId: null,
    createdAt: '2026-12-05T10:00:00.000Z',
    updatedAt: null,
    ...over,
  };
}

describe('تنسيق الأرقام', () => {
  it('fmt بيعرض كسور الجنيه وقت ما تكون موجودة', () => {
    expect(fmt(123456)).toBe('1,234.56');
    expect(fmt(123400)).toBe('1,234');
    expect(fmt(0)).toBe('0');
  });

  it('fmtInput بيسيب الرقم من غير كسور', () => {
    expect(fmtInput(120000)).toBe('1200');
    expect(fmtInput(12050)).toBe('120.50');
  });

  it('toMinor بيقرا العربي والفواصل', () => {
    expect(toMinor('120.50')).toBe(12050);
    expect(toMinor('١٢٠')).toBe(12000);
    expect(toMinor('abc')).toBeNull();
    expect(toMinor('')).toBeNull();
  });

  it('arCount بيجمع صح', () => {
    expect(arCount(1, 'عملية واحدة', 'عمليتين', 'عمليات')).toBe('عملية واحدة');
    expect(arCount(2, 'عملية واحدة', 'عمليتين', 'عمليات')).toBe('عمليتين');
    expect(arCount(7, 'عملية واحدة', 'عمليتين', 'عمليات')).toBe('7 عمليات');
  });

  it('numClass بيصغّر الأرقام الطويلة', () => {
    expect(numClass('1,234.56')).toBe('');
    expect(numClass('12,345,678.90')).toBe('long');
    expect(numClass('123,456,789.00')).toBe('xlong');
  });
});

describe('الشهر المالي', () => {
  it('بداية الشهر يوم 1: نفس الشهر', () => {
    expect(periodOf('2026-12-01', 1)).toBe('2026-12');
    expect(periodOf('2026-12-31', 1)).toBe('2026-12');
  });

  it('بداية الشهر يوم 25: من 25 لـ 24', () => {
    expect(periodOf('2026-12-25', 25)).toBe('2026-12');
    expect(periodOf('2026-12-24', 25)).toBe('2026-11');
    expect(periodOf('2026-12-01', 25)).toBe('2026-11');
  });

  it('يناير مع بداية 25 بيرجع لديسেম্বর', () => {
    expect(periodOf('2027-01-10', 25)).toBe('2026-12');
  });

  it('thisPeriod بيستخدم النهارده', () => {
    expect(thisPeriod(1, new Date(2026, 11, 15))).toBe('2026-12');
    expect(thisPeriod(25, new Date(2026, 11, 15))).toBe('2026-11');
  });

  it('periodRangeLabel بيكتب المدى', () => {
    expect(periodRangeLabel('2026-12', 25)).toContain('25');
    expect(periodRangeLabel('2026-12', 25)).toContain('24');
    expect(periodRangeLabel('2026-12', 1)).toBe('ديسمبر 2026');
  });
});

describe('حسابات الشهر', () => {
  const base: AppState = {
    ...defaultState(),
    transactions: [
      tx({ type: 'income', amount: 500000, categoryId: 'c-salary', date: '2026-12-01' }),
      tx({ amount: 30000, categoryId: 'c-akl', date: '2026-12-02' }),
      tx({ amount: 20000, categoryId: 'c-akl', date: '2026-12-03' }),
      tx({ amount: 99900, categoryId: 'c-beit', date: '2026-11-20' }),
    ],
  };

  it('totals بيجمع الداخل والخارج', () => {
    const t = totals(txsOfPeriod(base, '2026-12'));
    expect(t.income).toBe(500000);
    expect(t.expense).toBe(50000);
    expect(t.net).toBe(450000);
  });

  it('txsOfPeriod بيحترم بداية الشهر', () => {
    const withStart: AppState = { ...base, settings: { ...base.settings, monthStart: 25 } };
    // بداية الشهر 25: فترة نوفمبر هي 25 نوفمبر — 24 ديسمبر
    const list = txsOfPeriod(withStart, '2026-11');
    expect(list.map((t) => t.amount).sort()).toEqual([20000, 30000, 500000].sort());
    // و20 نوفمبر بيتبع فترة أكتوبر
    const october = txsOfPeriod(withStart, '2026-10');
    expect(october.map((t) => t.amount)).toEqual([99900]);
  });

  it('spentByCategory بيجمع لكل تصنيف', () => {
    const map = spentByCategory(base, '2026-12');
    expect(map['c-akl']).toBe(50000);
    expect(map['c-beit']).toBeUndefined();
  });

  it('goalSaved بيجمع الإيداعات', () => {
    const withGoal: AppState = {
      ...base,
      goals: [{ id: 'g1', name: 'لابتوب', target: 2500000, createdAt: '2026-12-01', archived: false }],
      transactions: [...base.transactions, tx({ amount: 150000, goalId: 'g1', categoryId: 'c-tahweesh' })],
    };
    expect(goalSaved(withGoal, 'g1')).toBe(150000);
  });
});

describe('التخزين والنسخ الاحتياطي', () => {
  it('الملف التالف بيرجع null', () => {
    expect(normalizeState(null)).toBeNull();
    expect(normalizeState({ transactions: [], categories: [] })).toBeNull();
    expect(normalizeState('x')).toBeNull();
  });

  it('الاستيراد بيرجع كل حاجة زي ما كانت', () => {
    const state: AppState = {
      ...defaultState(),
      transactions: [tx({ amount: 12345 }), tx({ amount: 5000, type: 'income', categoryId: 'c-salary' })],
    };
    const backup = buildBackup(state, '2026-12-15T20:00:00.000Z');
    const back = parseBackup(JSON.stringify(backup));
    expect(back).not.toBeNull();
    expect(back!.transactions).toHaveLength(2);
    expect(back!.transactions[0].amount).toBe(12345);
    expect(back!.transactions[1].type).toBe('income');
  });

  it('بيقرا ملف النسخة القديمة (الويب) كمان', () => {
    const legacy = {
      app: 'masareefi',
      version: 1,
      data: {
        categories: [{ id: 'c-akl', name: 'أكل', kind: 'expense', archived: false }],
        transactions: [{
          id: 't1', type: 'expense', amount: 5000, categoryId: 'c-akl',
          note: '', date: '2026-12-01', createdAt: '2026-12-01T00:00:00.000Z',
        }],
        budgets: { '2026-12': { 'c-akl': 40000 } },
        goals: [],
        theme: 'auto',
      },
    };
    const back = parseBackup(JSON.stringify(legacy));
    expect(back).not.toBeNull();
    expect(back!.transactions).toHaveLength(1);
    expect(back!.budgets['2026-12']['c-akl']).toBe(40000);
    expect(back!.settings.currency).toBe('EGP');
  });

  it('عملية بتصنيف مش موجود بتتحول لأخرى بدل ما تضيع', () => {
    const broken = {
      categories: [{ id: 'c-akl', name: 'أكل', kind: 'expense', archived: false }],
      transactions: [{
        id: 't1', type: 'expense', amount: 5000, categoryId: 'gone',
        note: '', date: '2026-12-01', createdAt: '2026-12-01T00:00:00.000Z',
      }],
    };
    const back = normalizeState(broken);
    expect(back).not.toBeNull();
    expect(back!.transactions[0].categoryId).not.toBe('gone');
    expect(back!.categories.some((c) => c.id === back!.transactions[0].categoryId)).toBe(true);
  });

  it('إعدادات غلط بترجع للافتراضي', () => {
    const back = normalizeState({
      categories: [{ id: 'c-akl', name: 'أكل', kind: 'expense', archived: false }],
      transactions: [],
      settings: { sound: 'yes', volume: 5, currency: 'GBP', monthStart: 99 },
    });
    expect(back!.settings.sound).toBe(true);
    expect(back!.settings.volume).toBe(1);
    expect(back!.settings.currency).toBe('EGP');
    expect(back!.settings.monthStart).toBe(1);
  });
});
