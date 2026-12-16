import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';

/**
 * التعرف على الكلام.
 *
 * على أندرويد بيستخدم خدمة التعرف بتاعة النظام، والسلوك الحقيقي بيختلف
 * حسب الإصدار (اتأكدنا منه من جدول توافق المكتبة، 12 يوليو 2025):
 *   - نتائج لحظية (interim): كل الإصدارات ✅
 *   - قياس مستوى الصوت: كل الإصدارات ✅  ← ده اللي بيحرّك الموجة
 *   - continuous: أندرويد 13+ بس. تحته بنعمل restart يدوي بعد كل نتيجة
 *   - on-device: أندرويد 13+ بس، وبعد تنزيل موديل اللغة
 *
 * كل ده بيتعرض في شاشة التشخيص: المحرك اللي اشتغل فعلاً، وعدد الـ restarts.
 */

export type SpeechState = 'idle' | 'listening' | 'error';
export type SpeechEngine = 'on-device' | 'online' | 'unknown';

export interface Speech {
  state: SpeechState;
  interim: string;
  error: string | null;
  /** مستوى الصوت الحقيقي من المايك: من -2 (ساكت) لـ 10 (عالي) */
  level: number;
  engine: SpeechEngine;
  restarts: number;
  start: (onFinal: (text: string) => void, opts?: { correction?: boolean }) => Promise<void>;
  stop: () => void;
  abort: () => void;
  clearError: () => void;
}

const ANDROID_VER = Platform.OS === 'android' ? Number(Platform.Version) : 99;

function messageFor(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'المايك مقفول. اسمح للتطبيق بالمايك من إعدادات الموبايل، أو اكتب الجملة هنا.';
    case 'no-speech':
    case 'speech-timeout':
      return 'مسمعتش حاجة. جرّب المايك تاني أو اكتب.';
    case 'network':
      return 'التعرف على الكلام محتاج نت ومش لاقيه دلوقتي. اكتب الجملة، نفس السرعة.';
    case 'language-not-supported':
      return 'التعرف على العربي مش متاح على الجهاز ده. اكتب الجملة وهنفهمها.';
    case 'busy':
      return 'التعرف مشغول دلوقتي. جرّب تاني بعد لحظة أو اكتب.';
    default:
      return 'التعرف على الكلام وقف. اكتب الجملة هنا.';
  }
}

export function useSpeech(): Speech {
  const [state, setState] = useState<SpeechState>('idle');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState(-2);
  const [engine, setEngine] = useState<SpeechEngine>('unknown');
  const [restarts, setRestarts] = useState(0);
  const onFinalRef = useRef<((text: string) => void) | null>(null);
  const active = useRef(false);
  const tries = useRef(0);

  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results?.[0]?.transcript ?? '';
    if (event.isFinal) {
      const cb = onFinalRef.current;
      setInterim('');
      if (text.trim() && cb) {
        active.current = false;
        onFinalRef.current = null;
        setState('idle');
        cb(text.trim());
      }
    } else {
      setInterim(text);
    }
  });

  useSpeechRecognitionEvent('volumechange', (event) => {
    // -2..10
    setLevel(typeof event.value === 'number' ? event.value : -2);
  });

  useSpeechRecognitionEvent('error', (event) => {
    const code = String(event.error);
    // «no-speech» بعد صمت طويل مش خطأ حقيقي: بنكمّل لو لسه بنسمع
    if (active.current && (code === 'no-speech' || code === 'speech-timeout') && tries.current < 3) {
      tries.current += 1;
      setRestarts((r) => r + 1);
      return;
    }
    active.current = false;
    setState('error');
    setError(messageFor(code));
    onFinalRef.current = null;
  });

  useSpeechRecognitionEvent('end', () => {
    if (active.current && tries.current < 3) {
      tries.current += 1;
      setRestarts((r) => r + 1);
      return;
    }
    setState((prev) => (prev === 'error' ? prev : 'idle'));
    setLevel(-2);
  });

  useEffect(
    () => () => {
      try {
        ExpoSpeechRecognitionModule.abort();
      } catch {
        // مفيش حاجة شغالة
      }
    },
    [],
  );

  const start = useCallback(async (onFinal: (text: string) => void) => {
    setError(null);
    setInterim('');
    setLevel(-2);
    tries.current = 0;
    onFinalRef.current = onFinal;

    try {
      if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
        setState('error');
        setError('الجهاز ده مش فيه خدمة تعرف على الكلام. اكتب الجملة، نفس السرعة.');
        return;
      }
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) {
        setState('error');
        setError('محتاج إذن المايك عشان أسجل بالصوت. اكتب الجملة، أو اسمح بالمايك من إعدادات الموبايل.');
        return;
      }

      /* هل الجهاز بيدعم التعرف على الجهاز نفسه للعربي؟ */
      let onDevice = false;
      try {
        // التعرف على الجهاز: أندرويد 13+، وبشرط إن موديل العربي متسطّب فعلاً
        onDevice = ANDROID_VER >= 33 && ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
        if (onDevice) {
          const res = await ExpoSpeechRecognitionModule.getSupportedLocales({});
          const installed = res?.installedLocales ?? [];
          onDevice = installed.some((l: string) => String(l).toLowerCase().startsWith('ar'));
        }
      } catch {
        onDevice = false;
      }
      setEngine(onDevice ? 'on-device' : 'online');

      active.current = true;
      setState('listening');
      ExpoSpeechRecognitionModule.start({
        lang: 'ar-EG',
        interimResults: true,
        continuous: ANDROID_VER >= 33,
        maxAlternatives: 1,
        requiresOnDeviceRecognition: onDevice,
        addsPunctuation: false,
        volumeChangeEventOptions: { enabled: true, intervalMillis: 90 },
      });
    } catch {
      active.current = false;
      setState('error');
      setError('مقدرتش أفتح المايك. اكتب الجملة هنا.');
    }
  }, []);

  const stop = useCallback(() => {
    active.current = false;
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      setState('idle');
    }
  }, []);

  const abort = useCallback(() => {
    active.current = false;
    onFinalRef.current = null;
    try {
      ExpoSpeechRecognitionModule.abort();
    } catch {
      // خلاص
    }
    setState('idle');
    setInterim('');
    setLevel(-2);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
    setState('idle');
  }, []);

  return { state, interim, error, level, engine, restarts, start, stop, abort, clearError };
}
