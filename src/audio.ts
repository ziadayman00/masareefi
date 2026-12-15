import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';

/**
 * الأصوات: خمس نغمات قصيرة متولدة (ملفات wav في assets/sounds)،
 * كلها بتحترم مفتاح الصوت ومستوى الصوت من الإعدادات.
 * مفيش أي صوت بيشتغل لوحده: كل نداء جاي من فعل المستخدم.
 */

export type Cue = 'start' | 'stop' | 'save' | 'error' | 'nav';

const SOURCES: Record<Cue, number> = {
  start: require('../assets/sounds/start.wav'),
  stop: require('../assets/sounds/stop.wav'),
  save: require('../assets/sounds/save.wav'),
  error: require('../assets/sounds/error.wav'),
  nav: require('../assets/sounds/nav.wav'),
};

const players: Partial<Record<Cue, AudioPlayer>> = {};
let modeReady = false;

async function ensureMode() {
  if (modeReady) return;
  modeReady = true;
  try {
    // عشان الصوت يشتغل حتى لو الموبايل على صامت
    await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false });
  } catch {
    // لو فشل مش مشكلة، الصوت هيفضل شغال في الوضع العادي
  }
}

function playerFor(cue: Cue): AudioPlayer | null {
  try {
    if (!players[cue]) players[cue] = createAudioPlayer(SOURCES[cue]);
    return players[cue] ?? null;
  } catch {
    return null;
  }
}

export interface SoundSettings {
  enabled: boolean;
  /** 0 لـ 1 */
  volume: number;
}

export function playCue(cue: Cue, settings: SoundSettings) {
  if (!settings.enabled) return;
  const volume = Math.max(0, Math.min(1, settings.volume));
  if (volume <= 0) return;
  void ensureMode();
  const p = playerFor(cue);
  if (!p) return;
  try {
    p.volume = volume;
    void p.seekTo(0);
    p.play();
  } catch {
    // لو المتصفح أو النظام رفض، بنكمل من غير صوت
  }
}
