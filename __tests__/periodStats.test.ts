import { periodDays } from '../src/domain/periodStats';

/* «باقي أيام» و«متوسط اليوم» أرقام بيقراها المستخدم كل يوم،
   فلازم تتثبت على تاريخ معروف مش على ساعة الجهاز. */

const NOW = new Date(2026, 11, 16); // 16 ديسمبر 2026

describe('periodDays', () => {
  it('شهر ميلادي عادي', () => {
    const d = periodDays('2026-12', 1, NOW);
    expect(d.total).toBe(31);
    expect(d.elapsed).toBe(16);
    expect(d.left).toBe(15);
    expect(d.isFuture).toBe(false);
    expect(d.isPast).toBe(false);
  });

  it('شهر مالي بيبدأ يوم 25 — بنحسب من 25 لـ 24', () => {
    const d = periodDays('2026-11', 25, NOW);
    expect(d.total).toBe(30);
    expect(d.elapsed).toBe(22);
    expect(d.left).toBe(8);
  });

  it('شهر مالي لسه ما بدأش', () => {
    const d = periodDays('2026-12', 25, NOW);
    expect(d.isFuture).toBe(true);
    expect(d.elapsed).toBe(0);
    expect(d.left).toBe(d.total);
  });

  it('شهر خلص: كل أيامه عدّت', () => {
    const d = periodDays('2026-10', 1, NOW);
    expect(d.isPast).toBe(true);
    expect(d.elapsed).toBe(d.total);
    expect(d.left).toBe(0);
  });

  it('فبراير في سنة كبيسة 29 يوم', () => {
    const d = periodDays('2028-02', 1, new Date(2028, 1, 10));
    expect(d.total).toBe(29);
    expect(d.left).toBe(19);
  });
});
