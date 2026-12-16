import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

/**
 * هل فيه نت دلوقتي؟
 *
 * بنستخدمه في حالة واحدة بس: لما التعرف على الكلام على الجهاز مش متاح
 * (يعني هيستخدم خدمة النظام اللي محتاجة نت) ونكون أوفلاين، فنقولها للمستخدم
 * قبل ما يفشل التعرف، مش بعده. على الويب navigator.onLine بيقولها على طول،
 * وعلى أندرويد بنسأل مرة واحدة بس وبنعيد السؤال لما التطبيق يرجع للمقدمة.
 */
export function useOnline(enabled: boolean): boolean {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && 'onLine' in navigator) {
      /* للفحص البصري على الويب فقط: ?offline=1 بيفتح سطر مفيش نت */
      if (new URLSearchParams(window.location.search).get('offline') === '1') {
        setOnline(false);
        return;
      }
      const update = () => setOnline(navigator.onLine);
      update();
      window.addEventListener('online', update);
      window.addEventListener('offline', update);
      return () => {
        window.removeEventListener('online', update);
        window.removeEventListener('offline', update);
      };
    }
    let cancelled = false;
    const probe = () => {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = setTimeout(() => ctl?.abort(), 2500);
      fetch('https://clients3.google.com/generate_204', { method: 'GET', signal: ctl?.signal as never })
        .then((r) => { if (!cancelled) setOnline(r.ok || r.status === 204); })
        .catch(() => { if (!cancelled) setOnline(false); })
        .finally(() => clearTimeout(timer));
    };
    probe();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') probe(); });
    return () => { cancelled = true; sub.remove(); };
  }, [enabled]);

  return online;
}
