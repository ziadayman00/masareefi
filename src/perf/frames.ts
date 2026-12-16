import { useEffect, useState } from 'react';

/**
 * قياس الفريمات.
 *
 * بنقيس الفرق بين كل فريم والتاني من requestAnimationFrame، وبنحسب
 * الوسيط وp95 كل ٦٠ فريم. لو p95 عدّى 22ms (يعني أقل من ~45 فريم في
 * التانية) تلات مرات ورا بعض، بنفترض إن البلور الحقيقي هو السبب وبننزل
 * تلقائي لسطح شبه شفاف ثابت.
 *
 * ملاحظة أمانة: ده بيقيس إيقاع الفريمات على خيط الـ JS. مش بديل عن
 * قياس على جهاز حقيقي بـ `adb shell dumpsys gfxinfo`، لكنه كافي عشان
 * التطبيق يقرر لوحده إنه يشيل البلور من غيره ما حد يشتكي.
 */

export interface PerfSnapshot {
  fps: number;
  p95: number;
  samples: number;
  /** false يعني نزلنا للسطح الثابت */
  blurAllowed: boolean;
  /** عدد مرات النزول التلقائي */
  downgrades: number;
}

const EMPTY: PerfSnapshot = { fps: 0, p95: 0, samples: 0, blurAllowed: true, downgrades: 0 };

let snapshot: PerfSnapshot = EMPTY;
const listeners = new Set<(s: PerfSnapshot) => void>();
let started = false;

function publish(next: Partial<PerfSnapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((l) => l(snapshot));
}

function pct(sorted: number[], p: number) {
  if (!sorted.length) return 0;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))));
  return sorted[i];
}

export function startFrameMonitor() {
  if (started) return;
  started = true;

  let last = 0;
  let deltas: number[] = [];
  let badWindows = 0;

  const tick = (t: number) => {
    if (last) {
      const d = t - last;
      // نتجاهل أول فريم وأي فجوة كبيرة (التطبيق كان في الخلفية)
      if (d > 0 && d < 200) deltas.push(d);
    }
    last = t;

    if (deltas.length >= 60) {
      const sorted = [...deltas].sort((a, b) => a - b);
      const median = pct(sorted, 50);
      const p95 = pct(sorted, 95);
      deltas = [];

      if (p95 > 22) badWindows += 1;
      else badWindows = 0;

      const shouldDowngrade = snapshot.blurAllowed && badWindows >= 3;
      publish({
        fps: Math.round(1000 / Math.max(1, median)),
        p95: Math.round(p95),
        samples: snapshot.samples + 1,
        blurAllowed: shouldDowngrade ? false : snapshot.blurAllowed,
        downgrades: shouldDowngrade ? snapshot.downgrades + 1 : snapshot.downgrades,
      });
    }
    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

export function getPerf() {
  return snapshot;
}

export function subscribePerf(fn: (s: PerfSnapshot) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** hook للشاشات اللي عايزة تعرض القياس أو تقرر على أساسه */
export function usePerf(): PerfSnapshot {
  const [s, setS] = useState<PerfSnapshot>(snapshot);
  useEffect(() => subscribePerf(setS), []);
  return s;
}

/** زر إعادة التجربة بعد ما البلور ينزل تلقائي */
export function retryBlur() {
  publish({ blurAllowed: true, downgrades: snapshot.downgrades });
}
