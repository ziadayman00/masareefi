import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { RecurringTransaction } from '../domain/types';

const CHANNEL_ID = 'recurring-reminders';
let syncQueue: Promise<void> = Promise.resolve();

export async function requestReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted || current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted || requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  } catch {
    return false;
  }
}

async function syncNow(rules: RecurringTransaction[]): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'تذكيرات المصروفات',
        description: 'تذكير محلي لتسجيل المصروفات والدخول المتكرر',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 180, 100, 180],
        lightColor: '#0B0D0C',
      });
    }

    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const old = scheduled.filter((request) => request.content.data?.kind === 'recurring');
    await Promise.all(old.map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)));

    const permissions = await Notifications.getPermissionsAsync();
    if (!permissions.granted && permissions.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL) return true;

    for (const rule of rules.filter((item) => item.enabled)) {
      const trigger: Notifications.SchedulableNotificationTriggerInput = Platform.OS === 'ios'
        ? {
            type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
            day: rule.dayOfMonth,
            hour: rule.hour,
            minute: 0,
            repeats: true,
          }
        : {
            type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
            day: rule.dayOfMonth,
            hour: rule.hour,
            minute: 0,
            channelId: CHANNEL_ID,
          };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'ميعاد تسجيلك الدوري',
          body: `سجّل ${rule.title} بعد ما تراجع المبلغ والتصنيف.`,
          data: { kind: 'recurring', recurringId: rule.id },
          sound: true,
        },
        trigger,
      });
    }
    return true;
  } catch {
    return false;
  }
}

/** حافظ على تتابع الإلغاء والجدولة حتى لا تتكرر التذكيرات عند تعديلات متقاربة. */
export function syncRecurringNotifications(rules: RecurringTransaction[]): Promise<boolean> {
  const sync = syncQueue.then(() => syncNow(rules)).catch(() => false);
  syncQueue = sync.then(() => undefined);
  return sync;
}
