import { DEFAULT_CATEGORIES } from '../src/domain/defaults';
import { parseSpoken } from '../src/domain/parse';

const TODAY = '2026-12-15';

function parse(text: string) {
  return parseSpoken(text, DEFAULT_CATEGORIES, TODAY);
}

function catName(id: string | null): string | null {
  return DEFAULT_CATEGORIES.find((c) => c.id === id)?.name ?? null;
}

describe('تفريغ الكلام المصري', () => {
  it('مية وعشرين مواصلات -> 120 / مواصلات', () => {
    const p = parse('مية وعشرين مواصلات');
    expect(p.amount).toBe(120);
    expect(catName(p.categoryId)).toBe('مواصلات');
    expect(p.type).toBe('expense');
  });

  it('خمسين أكل -> 50 / أكل', () => {
    const p = parse('خمسين أكل');
    expect(p.amount).toBe(50);
    expect(catName(p.categoryId)).toBe('أكل');
  });

  it('الف جنيه ايجار -> 1000 / بيت', () => {
    const p = parse('الف جنيه ايجار');
    expect(p.amount).toBe(1000);
    expect(catName(p.categoryId)).toBe('بيت');
  });

  it('ألفين وخمسمية -> 2500', () => {
    const p = parse('ألفين وخمسمية');
    expect(p.amount).toBe(2500);
  });

  it('خمسة وتلاتين قهوة -> 35 / أكل', () => {
    const p = parse('خمسة وتلاتين قهوة');
    expect(p.amount).toBe(35);
    expect(catName(p.categoryId)).toBe('أكل');
  });

  it('120 تاكسي -> 120 / مواصلات', () => {
    const p = parse('120 تاكسي');
    expect(p.amount).toBe(120);
    expect(catName(p.categoryId)).toBe('مواصلات');
  });

  it('قبضت 5000 راتب -> دخل / راتب', () => {
    const p = parse('قبضت 5000 راتب');
    expect(p.amount).toBe(5000);
    expect(p.type).toBe('income');
    expect(catName(p.categoryId)).toBe('راتب');
  });

  it('مية وعشرين من غير تصنيف -> أخرى', () => {
    const p = parse('مية وعشرين');
    expect(p.amount).toBe(120);
    expect(catName(p.categoryId)).toBe('أخرى');
  });

  it('من غير مبلغ -> null', () => {
    const p = parse('مواصلات');
    expect(p.amount).toBeNull();
    expect(catName(p.categoryId)).toBe('مواصلات');
  });

  it('امبارح -> تاريخ امبارح', () => {
    const p = parse('خمسين أكل امبارح');
    expect(p.date).toBe('2026-12-14');
  });

  it('أول امبارح -> قبله بيومين', () => {
    const p = parse('مية مواصلات اول امبارح');
    expect(p.date).toBe('2026-12-13');
  });

  it('أرقام عربية ١٢٠ بتتحول', () => {
    const p = parse('١٢٠ تاكسي');
    expect(p.amount).toBe(120);
  });

  it('كسر عشري: 12.50 قهوة', () => {
    const p = parse('12.50 قهوة');
    expect(p.amount).toBe(12.5);
  });

  it('ملاحظة فاضلة بعد المبلغ والتصنيف', () => {
    const p = parse('مية وعشرين مواصلات مشوار الشغل');
    expect(p.amount).toBe(120);
    expect(p.note).toContain('مشوار');
  });

  it('بيتجاهل كلمات الحشو زي «جنيه» و«دفعت»', () => {
    const p = parse('دفعت خمسين جنيه أكل');
    expect(p.amount).toBe(50);
    expect(p.note).toBe('');
  });

  it('«الف وخمسمية» = 1500', () => {
    const p = parse('الف وخمسمية ايجار');
    expect(p.amount).toBe(1500);
  });

  it('مليون وميتين الف = 1200000', () => {
    const p = parse('مليون وميتين الف');
    expect(p.amount).toBe(1200000);
  });

  it('تصنيف مؤرشف بيتجاهل ويتحول لأخرى', () => {
    const cats = DEFAULT_CATEGORIES.map((c) =>
      c.name === 'أكل' ? { ...c, archived: true } : c,
    );
    const p = parseSpoken('خمسين أكل', cats, TODAY);
    expect(catName(p.categoryId)).not.toBe('أكل');
    expect(p.categoryId).not.toBeNull();
  });
});
