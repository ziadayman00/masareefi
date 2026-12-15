import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';

/**
 * التعرف على الكلام من الجهاز نفسه (مش من المتصفح).
 * على أندرويد بيستخدم خدمة التعرف بتاعة النظام، وبيطلب صلاحية المايك
 * بشكل صريح قبل ما يبدأ.
 *
 * كل جلسة ليها رقم، وأي نتيجة بتوصل بعد ما الجلسة اتقفلت بتترمي،
 * عشان نتيجة متأخرة متفتحش شاشة اتقفلت.
 */

export type SpeechState = 'idle' | 'listening' | 'error';

export interface Speech {
  state: SpeechState;
  interim: string;
  error: string | null;
  start: (onFinal: (text: string) => void) => Promise<void>;
  stop: () => void;
  abort: () => void;
  clearError: () => void;
}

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
  const session = useRef(0);
  const onFinalRef = useRef<((text: string) => void) | null>(null);

  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results?.[0]?.transcript ?? '';
    if (event.isFinal) {
      const cb = onFinalRef.current;
      onFinalRef.current = null;
      setInterim('');
      setState('idle');
      if (text.trim() && cb) cb(text.trim());
    } else {
      setInterim(text);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    setState('error');
    setError(messageFor(String(event.error)));
    onFinalRef.current = null;
  });

  useSpeechRecognitionEvent('end', () => {
    setState((prev) => (prev === 'error' ? prev : 'idle'));
  });

  useEffect(() => () => {
    // لما الشاشة تتقفل بنوقف التعرف
    try {
      ExpoSpeechRecognitionModule.abort();
    } catch {
      // مفيش حاجة شغالة
    }
  }, []);

  const start = useCallback(async (onFinal: (text: string) => void) => {
    session.current += 1;
    setError(null);
    setInterim('');
    onFinalRef.current = onFinal;

    try {
      const available = ExpoSpeechRecognitionModule.isRecognitionAvailable();
      if (!available) {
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
      setState('listening');
      ExpoSpeechRecognitionModule.start({
        lang: 'ar-EG',
        interimResults: true,
        continuous: false,
        maxAlternatives: 1,
        // على أندرويد: نستخدم خدمة النظام الافتراضية
        requiresOnDeviceRecognition: false,
        addsPunctuation: false,
      });
    } catch {
      setState('error');
      setError('مقدرتش أفتح المايك. اكتب الجملة هنا.');
    }
  }, []);

  const stop = useCallback(() => {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      setState('idle');
    }
  }, []);

  const abort = useCallback(() => {
    session.current += 1;
    onFinalRef.current = null;
    try {
      ExpoSpeechRecognitionModule.abort();
    } catch {
      // خلاص
    }
    setState('idle');
    setInterim('');
  }, []);

  const clearError = useCallback(() => {
    setError(null);
    setState('idle');
  }, []);

  return { state, interim, error, start, stop, abort, clearError };
}
