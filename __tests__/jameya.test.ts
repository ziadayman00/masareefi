import { addMonths, monthsBetween, money, pot, status, turnMonth, validate, type Jameya } from '../src/lib/jameya';

const work: Jameya = {
  id: 'j1',
  name: 'جمعية الشغل',
  members: ['me', 'mahmoud', 'sara', 'hasan', 'nour', 'karim'],
  installment: 1000,
  startMonth: '2026-09',
  myIndex: 3,
};

describe('شهور', () => {
  it('بيضيف شهور ويعبر السنة', () => {
    expect(addMonths('2026-09', 3)).toBe('2026-12');
    expect(addMonths('2026-11', 2)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });

  it('بيحسب الفرق بين شهرين', () => {
    expect(monthsBetween('2026-09', '2026-12')).toBe(3);
    expect(monthsBetween('2026-12', '2026-09')).toBe(-3);
    expect(monthsBetween('2026-09', '2027-09')).toBe(12);
  });
});

describe('الجمعية', () => {
  it('الحصّالة = القسط × الأعضاء', () => {
    expect(pot(work)).toBe(6000);
  });

  it('دوري في الشهر الرابع من البداية', () => {
    expect(turnMonth(work, work.myIndex)).toBe('2026-12');
  });

  it('في شهر الدور: 4 أقساط اتدفعت، الباقي 2,000، ودوري دلوقتي', () => {
    const s = status(work, '2026-12');
    expect(s.holderThisMonth).toBe(3);
    expect(s.paidCount).toBe(4);
    expect(s.remainingForMe).toBe(2000);
    expect(s.myTurnNow).toBe(true);
    expect(s.done).toBe(false);
    expect(s.nextDueMonth).toBe('2027-01');
  });

  it('قبل البداية: مفيش أقساط ولا دور', () => {
    const s = status(work, '2026-08');
    expect(s.paidCount).toBe(0);
    expect(s.holderThisMonth).toBeNull();
    expect(s.remainingForMe).toBe(6000);
    expect(s.myTurnNow).toBe(false);
    expect(s.nextDueMonth).toBe('2026-09');
  });

  it('بعد آخر دور: خلصت ومفيش قسط جاي', () => {
    const s = status(work, '2027-03');
    expect(s.done).toBe(true);
    expect(s.paidCount).toBe(6);
    expect(s.remainingForMe).toBe(0);
    expect(s.nextDueMonth).toBeNull();
    expect(s.myTurnNow).toBe(false);
  });

  it('بيوقف عند آخر دور حتى لو عدّى شهور كتير', () => {
    const s = status(work, '2030-01');
    expect(s.paidCount).toBe(6);
    expect(s.done).toBe(true);
  });
});

describe('التحقق', () => {
  it('جمعية سليمة', () => {
    expect(validate(work)).toEqual([]);
  });

  it('بيمسك الأخطاء', () => {
    const bad: Jameya = { ...work, members: ['me'], installment: 0, myIndex: 5, startMonth: '2026-13' };
    const errors = validate(bad);
    expect(errors.length).toBe(4);
  });

  it('بيمسك العضو المتكرر', () => {
    expect(validate({ ...work, members: ['me', 'me'] })).toContain('فيه عضو متكرر');
  });
});

describe('الأرقام', () => {
  it('بأرقام لاتينية وبفاصلة آلاف', () => {
    expect(money(6000)).toBe('6,000');
    expect(money(500)).toBe('500');
  });
});
