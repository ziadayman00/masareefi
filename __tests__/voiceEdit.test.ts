import { applyVoiceEdit } from '../src/domain/parse';
import { DEFAULT_CATEGORIES } from '../src/domain/defaults';

const base = {
  amount: '120',
  categoryId: 'c-mowaslat',
  type: 'expense' as const,
  note: '',
  date: '2026-12-16',
};

describe('تصحيح بالصوت', () => {
  it('«لأ خمسين» بيغيّر المبلغ ويسيب التصنيف', () => {
    const r = applyVoiceEdit(base, 'لأ خمسين', DEFAULT_CATEGORIES, '2026-12-16');
    expect(r.patch.amount).toBe('50');
    expect(r.patch.categoryId).toBeUndefined();
  });

  it('«لا خمسين أكل» بيغيّر المبلغ والتصنيف مع بعض', () => {
    const r = applyVoiceEdit(base, 'لا خمسين أكل', DEFAULT_CATEGORIES, '2026-12-16');
    expect(r.patch.amount).toBe('50');
    expect(r.patch.categoryId).toBe('c-akl');
  });

  it('رقم لوحده يعتبر تصحيح للمبلغ', () => {
    const r = applyVoiceEdit(base, 'تمانين', DEFAULT_CATEGORIES, '2026-12-16');
    expect(r.patch.amount).toBe('80');
  });

  it('كلمة تصنيف لوحدها بتغيّر التصنيف من غير ما تلمس المبلغ', () => {
    const r = applyVoiceEdit(base, 'قهوة', DEFAULT_CATEGORIES, '2026-12-16');
    expect(r.patch.categoryId).toBe('c-akl');
    expect(r.patch.amount).toBeUndefined();
  });

  it('كلام زيادة بيتحول لملاحظة', () => {
    const r = applyVoiceEdit(base, 'مع صاحبي', DEFAULT_CATEGORIES, '2026-12-16');
    expect(r.patch.note).toBeTruthy();
  });

  it('«امبارح» بيغيّر التاريخ', () => {
    const r = applyVoiceEdit(base, 'امبارح', DEFAULT_CATEGORIES, '2026-12-16');
    expect(r.patch.date).toBe('2026-12-15');
  });
});
