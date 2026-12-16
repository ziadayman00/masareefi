import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * الهابتكس: كل حاجة هنا best-effort.
 * لو الجهاز مش بيدعم النوع ده، أو المستخدم قافل اهتزاز اللمس من إعدادات
 * النظام، النداء بيرجع من غير ما يعمل حاجة — مفيش كراش ومفيش إعداد
 * مطلوب من المستخدم يفعّله.
 *
 * القاعدة: اهتزاز للمعنى، مش لكل لمسة. مفيش هابتك على السكرول خالص.
 */

let enabled = true;

/** بيتقفل لو المستخدم طلب كده من الإعدادات (اختياري، مش مطلوب) */
export function setHapticsEnabled(v: boolean) {
  enabled = v;
}

export function hapticsEnabled() {
  return enabled;
}

async function fire(run: () => Promise<void>) {
  if (!enabled) return;
  try {
    await run();
  } catch {
    /* الجهاز مش بيدعم — بنسكت */
  }
}

export const haptic = {
  /** ضغط الميكروفون: impact متوسط */
  mic: () => fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** ظهور كارت التأكيد: نجاح */
  success: () => fire(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** فشل: خطأ */
  error: () => fire(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
  /** تغيير التاب: selection */
  select: () => fire(() => Haptics.selectionAsync()),
  /** رقم الشهر بيتغير: خفيف */
  tick: () => fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** شيت بيفتح: خفيف */
  sheet: () => fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
};

/** هل الجهاز أصلاً بيدعم الاهتزاز؟ أندرويد بيقول لأحياناً، فبنسأله مرة واحدة */
export const hapticsSupported = Platform.OS === 'ios' || Platform.OS === 'android';
