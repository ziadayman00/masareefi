import { Dimensions, Platform } from 'react-native';

/**
 * حالة الزجاج الحقيقية على الجهاز — مش تخمين.
 * شاشة التشخيص بتقرا من هنا، فالمستخدم بيشوف أنهي مسار اشتغل فعلاً.
 */

export type GlassTier = 'shader' | 'blur' | 'static';

export interface GlassDiag {
  /** شيدر الـ backdrop اترجم على الجهاز */
  shaderOk: boolean;
  shaderError: string | null;
  /** كل شيدر لوحده، وخطؤه كامل من غير قص */
  liquidOk: boolean;
  rimOk: boolean;
  liquidError: string | null;
  rimError: string | null;
  /** بلور خلفي حقيقي من النظام (أندرويد 12+) */
  blurSupported: boolean;
  /** آخر محاولة التقاط backdrop */
  captureOk: boolean;
  captureMs: number | null;
  captureBytes: number | null;
  captures: number;
  captureFails: number;
  /** أنهي مسار بيستخدمه السطح */
  tier: GlassTier;
  android: number;
  screen: string;
}

let state: GlassDiag = {
  shaderOk: false,
  shaderError: null,
  liquidOk: false,
  rimOk: false,
  liquidError: null,
  rimError: null,
  blurSupported: Platform.OS === 'android' ? Number(Platform.Version) >= 31 : true,
  captureOk: false,
  captureMs: null,
  captureBytes: null,
  captures: 0,
  captureFails: 0,
  tier: 'static',
  android: Platform.OS === 'android' ? Number(Platform.Version) : 0,
  screen: '',
};

const listeners = new Set<(s: GlassDiag) => void>();

export function getGlassDiag(): GlassDiag {
  return state;
}

export function setGlassDiag(patch: Partial<GlassDiag>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
}

export function noteCapture(ok: boolean, ms: number, bytes: number) {
  setGlassDiag(
    ok
      ? { captureOk: true, captureMs: ms, captureBytes: bytes, captures: state.captures + 1 }
      : { captureOk: false, captureMs: ms, captureFails: state.captureFails + 1 },
  );
}

export function subscribeGlass(fn: (s: GlassDiag) => void) {
  listeners.add(fn);
  fn(state);
  return () => {
    listeners.delete(fn);
  };
}

export function screenSize() {
  const w = Dimensions.get('window');
  return { w: Math.round(w.width), h: Math.round(w.height) };
}

export function tierLabel(t: GlassTier): string {
  if (t === 'shader') return 'شيدر إزاحة على صورة الـ backdrop';
  if (t === 'blur') return 'بلور نظام حقيقي + حرف شيدر';
  return 'سطح ثابت شبه شفاف';
}
