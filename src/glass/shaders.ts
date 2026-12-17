import { Skia } from '@shopify/react-native-skia';
import type { SkRuntimeEffect } from '@shopify/react-native-skia';

/**
 * شيدر الزجاج السايل.
 *
 * اللي بيخلّيه «سايل» مش البلور: إزاحة (refraction) للـ backdrop عند الحرف
 * — البكسلات بتتزح بره الحرف زي عدسة، فالحرف بيكسر اللي وراه. وفوق كده
 * لمعة سبيكولار على الحرف، وتشتيح لوني خفيف (chromatic fringe)، وضباب.
 *
 * الشيدر بيشتغل كـ image filter على صورة الـ backdrop الملتقطة، فالإزاحة
 * بتحرّك بكسلات حقيقية من اللي ورا الزجاج، مش تدرّج ألوان.
 */
export const LIQUID_SRC = `
uniform shader image;
uniform float2 origin;
uniform float2 size;
uniform float radius;
uniform float refr;
uniform float blurAmt;
uniform float2 press;
uniform float pressAmt;
uniform float2 light;

float sdRR(float2 p, float2 b, float r) {
  float2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

half4 tap(float2 p) {
  return image.eval(p);
}

half4 main(float2 xy) {
  float2 hs = size * 0.5;
  float2 p = xy - origin - hs;
  float d = sdRR(p, hs, radius);

  float inside = 1.0 - smoothstep(-1.0, 1.0, d);
  // حزام الحرف: 1 عند الحد، بيخفّ على 18 بكسل لجوه
  float band = inside * (1.0 - smoothstep(-18.0, -1.0, d));

  // اتجاه العمودي على الحرف من تدرّج دالة المسافة
  float2 g = float2(
    sdRR(p + float2(1.0, 0.0), hs, radius) - d,
    sdRR(p + float2(0.0, 1.0), hs, radius) - d
  );
  float2 n = normalize(g + float2(1e-5, 1e-5));

  // الإزاحة: بتكبر عند الحرف، وبتزيد لحظة الضغط
  float amt = refr * pow(band, 1.5) * (1.0 + pressAmt * 0.9);
  float2 uv = xy - n * amt;

  // تشتيح لوني بسيط على الحرف
  float ca = band * 0.9;
  half4 c;
  c.r = tap(uv + n * ca).r;
  c.g = tap(uv).g;
  c.b = tap(uv - n * ca).b;
  c.a = 1.0;

  // ضباب: خمس عينات
  if (blurAmt > 0.4) {
    half4 b = tap(uv);
    b += tap(uv + float2(blurAmt, 0.0));
    b += tap(uv - float2(blurAmt, 0.0));
    b += tap(uv + float2(0.0, blurAmt));
    b += tap(uv - float2(0.0, blurAmt));
    c = mix(c, b * 0.2, 0.72);
  }

  // لمعة سبيكولار على الحرف في اتجاه الضوء
  float2 l = normalize(light);
  float spec = pow(max(0.0, dot(n, l)), 7.0) * band;
  c.rgb += half3(spec * 0.42, spec * 0.44, spec * 0.46);

  // خط ضوء رفيع جوّه الحرف من فوق
  float topGlow = inside * exp(-pow((d + 2.2) / 2.4, 2.0));
  c.rgb += half3(topGlow * 0.30, topGlow * 0.32, topGlow * 0.34);

  // نقطة ضوء بتتحرك مع الضغط
  float2 pd = xy - press;
  float touch = exp(-dot(pd, pd) / (size.x * size.x * 0.05)) * pressAmt;
  c.rgb += half3(touch * 0.16, touch * 0.17, touch * 0.18);

  // بره الحرف: شفاف
  c.a = inside;
  return c;
}
`;

/**
 * شيدر الحرف بس — للأسطح اللي مفيش وراها صورة ملتقطة (شريط التابات فوق
 * محتوى بيتحرك). بيرسم نفس بصريات الحرف (لمعة + تشتيح + ضوء) من غير ما
 * يعيّن backdrop، فالشكل متسق مع باقي الزجاج.
 */
export const RIM_SRC = `
uniform float2 size;
uniform float radius;
uniform float2 press;
uniform float pressAmt;
uniform float2 light;
uniform half3 tint;
uniform float alpha;

float sdRR(float2 p, float2 b, float r) {
  float2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

half4 main(float2 xy) {
  float2 hs = size * 0.5;
  float2 p = xy - hs;
  float d = sdRR(p, hs, radius);

  float inside = 1.0 - smoothstep(-1.0, 1.0, d);
  float band = inside * (1.0 - smoothstep(-14.0, -1.0, d));

  float2 g = float2(
    sdRR(p + float2(1.0, 0.0), hs, radius) - d,
    sdRR(p + float2(0.0, 1.0), hs, radius) - d
  );
  float2 n = normalize(g + float2(1e-5, 1e-5));
  float2 l = normalize(light);

  float spec = pow(max(0.0, dot(n, l)), 6.0) * band;
  float topGlow = inside * exp(-pow((d + 2.0) / 2.2, 2.0));

  float2 pd = xy - press;
  float touch = exp(-dot(pd, pd) / (size.x * size.x * 0.06)) * pressAmt;

  half3 col = tint;
  float a = alpha * inside;
  col += half3(spec * 0.5, spec * 0.52, spec * 0.55);
  col += half3(topGlow * 0.35, topGlow * 0.36, topGlow * 0.38);
  col += half3(touch * 0.20, touch * 0.21, touch * 0.22);
  a = clamp(a + spec * 0.5 + topGlow * 0.35 + touch * 0.20, 0.0, 1.0);

  return half4(col, a * inside);
}
`;

let liquid: SkRuntimeEffect | null = null;
let rim: SkRuntimeEffect | null = null;
let tried = false;
let liquidError: string | null = null;
let rimError: string | null = null;

export interface ShaderState {
  liquid: boolean;
  rim: boolean;
  /** أول خطأ موجود، للتوافق */
  error: string | null;
  /** خطأ كل شيدر لوحده — الشاشة بتعرض الاتنين، لأن واحد بس مش كفاية */
  liquidError: string | null;
  rimError: string | null;
}

/** بيترجم الشيدر مرة واحدة، وبيرجّع حالة حقيقية للشاشة التشخيصية */
export function ensureShaders(): ShaderState {
  if (tried) return state();
  tried = true;
  try {
    liquid = Skia.RuntimeEffect.Make(LIQUID_SRC);
    if (!liquid) liquidError = 'LIQUID_SRC: Skia رجّع null من RuntimeEffect.Make';
  } catch (e) {
    liquidError = `LIQUID_SRC: ${String(e)}`;
  }
  try {
    rim = Skia.RuntimeEffect.Make(RIM_SRC);
    if (!rim) rimError = 'RIM_SRC: Skia رجّع null من RuntimeEffect.Make';
  } catch (e) {
    rimError = `RIM_SRC: ${String(e)}`;
  }
  return state();
}

function state(): ShaderState {
  return {
    liquid: !!liquid,
    rim: !!rim,
    error: liquidError ?? rimError,
    liquidError,
    rimError,
  };
}

export function liquidEffect(): SkRuntimeEffect | null {
  ensureShaders();
  return liquid;
}

export function rimEffect(): SkRuntimeEffect | null {
  ensureShaders();
  return rim;
}

export function shaderStatus(): ShaderState {
  return ensureShaders();
}
