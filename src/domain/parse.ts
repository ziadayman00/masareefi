import type { Category, TxType } from './types';
import { isoOf, parseISO } from './format';

/**
 * تفريغ جملة مصرية منطوقة لمبلغ وتصنيف وملاحظة.
 * الدالة دي نقية (pure): مفيش حالة ولا تخزين، عشان تتختبر لوحدها.
 * أمثلة: «مية وعشرين مواصلات» -> 120 / مواصلات
 *        «الف جنيه ايجار»   -> 1000 / بيت
 *        «خمسين أكل امبارح» -> 50 / أكل / تاريخ امبارح
 */

/** توحيد الحروف والأرقام قبل المطابقة */
export function normalizeAr(input: string): string {
  return String(input ?? '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ئ/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ة/g, 'ه')
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06F0))
    .replace(/\u066B/g, '.')
    .replace(/(\d)[,٬](\d{3})(?=\D|$)/g, '$1$2')
    .replace(/[،,٬]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** أرقام الكلام المصري */
export const NUM_WORDS: Record<string, number> = {
  واحد: 1, واحده: 1, اتنين: 2, تنين: 2, تلاته: 3, تلات: 3, ثلاثه: 3, ثلاث: 3,
  اربعه: 4, اربع: 4, خمسه: 5, خمس: 5, سته: 6, ست: 6, سبعه: 7, سبع: 7,
  تمانيه: 8, تمن: 8, تمان: 8, تسعه: 9, تسع: 9, عشره: 10, عشر: 10,
  حداشر: 11, اتناشر: 12, تلاتاشر: 13, ثلاثتاشر: 13, اربعتاشر: 14, خمستاشر: 15,
  ستاشر: 16, سبعتاشر: 17, تمنتاشر: 18, تسعتاشر: 19,
  عشرين: 20, تلاتين: 30, تلاتيين: 30, اربعين: 40, خمسين: 50, ستين: 60,
  سبعين: 70, تمانين: 80, تسعين: 90,
  ميه: 100, مايه: 100, ميتين: 200, تلتيميه: 300, تلتميه: 300, تلاتميه: 300,
  ربعميه: 400, خمسميه: 500, ستميه: 600, سبعميه: 700, تمنميه: 800, تسعميه: 900,
  نص: 0.5, نصين: 1, ربع: 0.25, تلت: 0.333,
};

export const MULT_WORDS: Record<string, number> = {
  الف: 1000, الاف: 1000, الوف: 1000, الفين: 2000, مليون: 1000000, مليونين: 2000000,
};

type CatRule = { name: string; kind: TxType; words: string[] };
const BUILTIN_CATEGORY_IDS: Record<string, string> = {
  راتب: 'c-salary', 'شغل حر': 'c-freelance', 'دخل تاني': 'c-inc-okhra',
  أكل: 'c-akl', مواصلات: 'c-mowaslat', 'موبايل ونت': 'c-mobile',
  بيت: 'c-beit', شخصي: 'c-shakhsi', تحويش: 'c-tahweesh',
};

/** كلمات بتدل على التصنيف (مكتوبة موحّدة) */
export const CAT_WORDS: CatRule[] = [
  { name: 'راتب', kind: 'income', words: ['راتب', 'مرتب', 'قبض', 'قبضت'] },
  { name: 'شغل حر', kind: 'income', words: ['فريلانس', 'فري لانس', 'شغل حر', 'مشروع', 'عميل', 'شغلانه'] },
  {
    name: 'دخل تاني', kind: 'income',
    words: ['دخل', 'استلمت', 'جالي', 'كسبت', 'مكافاه', 'بونص', 'ايراد', 'عيديه', 'عايديه'],
  },
  {
    name: 'أكل', kind: 'expense',
    words: ['اكل', 'فطار', 'فطور', 'غدا', 'غداء', 'عشا', 'عشاء', 'مطعم', 'كافيه', 'قهوه',
      'ساندوتش', 'سندوتش', 'شاي', 'فاكهه', 'خضار', 'لحمه', 'فراخ', 'بيتزا', 'برجر',
      'حلويات', 'عصير', 'نسكافيه', 'بقاله', 'دليفري', 'طلبات', 'سوبر ماركت'],
  },
  {
    name: 'مواصلات', kind: 'expense',
    words: ['مواصلات', 'تاكسي', 'ميكروباص', 'ميكروباس', 'مترو', 'بنزين', 'اوبر', 'مشوار',
      'باص', 'اتوبيس', 'توك توك', 'قطار', 'تذكره', 'سولار'],
  },
  {
    name: 'موبايل ونت', kind: 'expense',
    words: ['باقه', 'شحن', 'رصيد', 'فودافون', 'اتصالات', 'اورنج', 'انترنت', 'موبايل', 'نت'],
  },
  {
    name: 'بيت', kind: 'expense',
    words: ['ايجار', 'كهربا', 'كهرباء', 'غاز', 'مياه', 'فاتوره', 'سباك', 'نجار', 'فرش',
      'صيانه', 'اجهزه', 'مستلزمات'],
  },
  {
    name: 'شخصي', kind: 'expense',
    words: ['لبس', 'هدوم', 'حلاق', 'دوا', 'دكتور', 'صيدليه', 'خروجه', 'جيم', 'عطر',
      'برفان', 'هديه', 'شخصي', 'سينما', 'ترفيه'],
  },
  { name: 'تحويش', kind: 'expense', words: ['حوش', 'حوشت', 'تحويش', 'اوفر', 'توفير'] },
];

const STOPWORDS = new Set(
  ['جنيه', 'جنيهات', 'ج', 'بجنيه', 'بالجنيه', 'في', 'علي', 'على', 'من', 'عن', 'انا', 'دفعت', 'صرفت',
    'اشتريت', 'ركبت', 'اكلت', 'جبت', 'كان', 'كانت', 'و', 'ب', 'ل', 'كمان', 'النهارده', 'امبارح',
    'دلوقتي', 'الصبح', 'بليل', 'بعد', 'قبل', 'عشان', 'ثمن', 'قيمه', 'قبضت', 'استلمت', 'كسبت']
    .map(normalizeAr),
);

const NORMALIZED_RULES = CAT_WORDS.map((r) => ({ ...r, words: r.words.map(normalizeAr) }));

export interface ParsedSpoken {
  /** المبلغ بالجنيه (مش قروش)، أو null لو مفيش مبلغ */
  amount: number | null;
  type: TxType;
  categoryId: string | null;
  note: string;
  /** YYYY-MM-DD */
  date: string;
  /** اسم التصنيف اللي اتطابق، للتشخيص */
  matched: string | null;
}

function findCategoryId(
  categories: Category[],
  name: string,
  kind: TxType,
): string | null {
  const want = normalizeAr(name);
  const active = categories.filter((c) => !c.archived && c.kind === kind);
  return active.find((c) => normalizeAr(c.name) === want)?.id
    ?? active.find((c) => c.id === BUILTIN_CATEGORY_IDS[name])?.id
    ?? null;
}

function cleanCategoryToken(token: string): string {
  let clean = token;
  if (clean.length > 1 && clean.startsWith('و')) clean = clean.slice(1);
  if (clean.startsWith('لل') && clean.length > 2) clean = clean.slice(2);
  else if ((clean.startsWith('ل') || clean.startsWith('ب')) && clean.length > 2) clean = clean.slice(1);
  if (clean.startsWith('ال') && clean.length > 2) clean = clean.slice(2);
  return clean;
}

function phraseTokens(tokens: string[], phrase: string): string[] | null {
  const wanted = normalizeAr(phrase).split(' ').filter(Boolean).map(cleanCategoryToken);
  if (!wanted.length) return null;
  for (let start = 0; start <= tokens.length - wanted.length; start += 1) {
    const candidate = tokens.slice(start, start + wanted.length);
    if (candidate.every((token, index) => cleanCategoryToken(token) === wanted[index])) return candidate;
  }
  return null;
}

export function parseSpoken(text: string, categories: Category[], today: string): ParsedSpoken {
  const norm = normalizeAr(text);
  const tokens = norm.split(' ').filter(Boolean);
  let amount: number | null = null;
  let amountTokens: string[] = [];

  // 1) أرقام مكتوبة: «120 مواصلات»
  const digit = norm.match(/\d+(?:[.,]\d+)?/);
  if (digit) {
    amount = parseFloat(digit[0].replace(',', '.'));
    amountTokens = tokens.filter((token) => token.includes(digit[0]));
  } else {
    // 2) أرقام بالكلام: «مية وعشرين» = 120، «الف وخمسمية» = 1500
    let total = 0;
    let current = 0;
    tokens.forEach((tok) => {
      const t = tok.replace(/^و/, '');
      if (MULT_WORDS[t] !== undefined) {
        current = (current || 1) * MULT_WORDS[t];
        total += current;
        current = 0;
        amountTokens.push(tok);
      } else if (NUM_WORDS[t] !== undefined) {
        current += NUM_WORDS[t];
        amountTokens.push(tok);
      }
    });
    if (total + current > 0) amount = total + current;
  }

  // 3) التصنيف: أول كلمة مفتاحية موجودة في الكلام
  let match: { name: string; kind: TxType; categoryId: string; tokens: string[] } | null = null;

  // اسم التصنيف الذي أنشأه المستخدم له الأولوية على الكلمات العامة.
  const customMatches = categories
    .filter((category) => !category.archived)
    .map((category) => ({ category, tokens: phraseTokens(tokens, category.name) }))
    .filter((item): item is { category: Category; tokens: string[] } => item.tokens !== null)
    .sort((a, b) => normalizeAr(b.category.name).length - normalizeAr(a.category.name).length);
  const custom = customMatches[0];
  if (custom) {
    match = {
      name: custom.category.name,
      kind: custom.category.kind,
      categoryId: custom.category.id,
      tokens: custom.tokens,
    };
  }

  for (const rule of NORMALIZED_RULES) {
    if (match) break;
    for (const word of rule.words) {
      const hit = phraseTokens(tokens, word);
      if (hit) {
        const categoryId = findCategoryId(categories, rule.name, rule.kind);
        if (!categoryId) continue;
        match = { name: rule.name, kind: rule.kind, categoryId, tokens: hit };
        break;
      }
    }
  }

  const type: TxType = match ? match.kind : 'expense';
  let categoryId = match ? match.categoryId : null;
  if (!categoryId) {
    const fallbackName = type === 'income' ? 'دخل تاني' : 'أخرى';
    categoryId =
      findCategoryId(categories, fallbackName, type) ??
      categories.find((c) => !c.archived && c.kind === type)?.id ??
      null;
  }

  // 4) الملاحظة: الكلام اللي فاضل بعد المبلغ والتصنيف
  const note = tokens
    .filter((t) => {
      if (amountTokens.includes(t)) return false;
      if (match && match.tokens.includes(t)) return false;
      if (STOPWORDS.has(t.replace(/^و/, ''))) return false;
      return true;
    })
    .join(' ')
    .slice(0, 60);

  // 5) التاريخ: «امبارح» و«أول امبارح»
  let date = today;
  const base = parseISO(today);
  if (norm.includes('اول امبارح')) {
    const d = new Date(base);
    d.setDate(d.getDate() - 2);
    date = isoOf(d);
  } else if (norm.includes('امبارح')) {
    const d = new Date(base);
    d.setDate(d.getDate() - 1);
    date = isoOf(d);
  }

  return { amount, type, categoryId, note, date, matched: match ? match.name : null };
}

/* ============================================================================
   تصحيح بالصوت: «لأ، خمسين» بيغيّر الرقم، و«قهوة» بتغيّر التصنيف، وأي كلام
   تاني بيتضاف كملاحظة. الدالة نقية ومختبرة.
   ========================================================================== */

const NEGATIONS = ['لا', 'لأ', 'لاء', 'غلط', 'مش', 'قصدي', 'انا قلت', 'اقصد', 'تصحيح'];

export interface VoiceEdit {
  patch: {
    amount?: string;
    categoryId?: string;
    type?: TxType;
    note?: string;
    date?: string;
  };
  message: string;
}

export function applyVoiceEdit(
  draft: { amount: string; categoryId: string | null; type: TxType; note: string; date: string },
  text: string,
  categories: Category[],
  today: string,
): VoiceEdit {
  const parsed = parseSpoken(text, categories, today);
  const norm = normalizeAr(text);
  const words = norm.split(' ').filter(Boolean);
  const negated = NEGATIONS.some((n) => norm.startsWith(n) || norm.includes(` ${n} `));
  const patch: VoiceEdit['patch'] = {};
  const said: string[] = [];

  const onlyAmount = words.length <= 3 && parsed.amount !== null && !parsed.matched;
  if (parsed.amount !== null && (negated || onlyAmount)) {
    patch.amount = String(parsed.amount);
    said.push(`المبلغ ${parsed.amount}`);
  }
  if (parsed.matched && parsed.categoryId) {
    patch.categoryId = parsed.categoryId;
    patch.type = parsed.type;
    said.push(`التصنيف ${parsed.matched}`);
  }
  if (parsed.date !== today) {
    patch.date = parsed.date;
    said.push('التاريخ اتغيّر');
  }
  if (!said.length) {
    const extra = parsed.note.trim();
    if (extra) {
      const merged = draft.note ? `${draft.note} · ${extra}`.slice(0, 60) : extra;
      patch.note = merged;
      said.push('الملاحظة اتحدّثت');
    }
  }

  return { patch, message: said.length ? said.join(' · ') : 'مفهمتش التصحيح، جرّب «لأ خمسين»' };
}
