import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import type { ViewStyle } from 'react-native';
import type { ThemePref } from './domain/types';

/**
 * نظام التصميم المعتمد: تلات طبقات، أساسي تيل، وسبعة ألوان للتصنيفات.
 * كل قيمة هنا مقيسة، مش محسوسة:
 *   نهاري  — الورقة #E3E9EF عند L* 92.1 والكارت أبيض L* 100 (فرق 7.9 نقطة).
 *   ليلي   — الورقة #070B10 عند L* 2.9، السطح #161F2A عند 11.4 (فرق 8.5)،
 *            والمرتفع #212D3B عند 18.0 (خطوة 6.6 كمان).
 *   التباين — كل لون تصنيف على الأبيض بين 4.55:1 و6.45:1، والنص الرمادي
 *             #55636F عند 6.18:1 (كان #7C8A97 عند 3.54:1 وده كان فاشل).
 */
export interface Palette {
  page: string;
  surface: string;
  surface2: string;
  line: string;
  line2: string;
  ink: string;
  ink2: string;
  muted: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  onAccent: string;
  /** جراديينت كارت الشهر */
  heroTop: string;
  heroBottom: string;
  heroInk: string;
  heroInkDim: string;
  /** الزجاج — للتحكم بس (شريط التابات والشيتات) */
  glass: string;
  glassTint: 'light' | 'dark';
  glassLine: string;
  /** لمعة الحرف العلوي للكارت */
  highlight: string;
  /** ضوء خلفي خفيف على الورقة */
  ambient: string;
  scrim: string;
}

export const LIGHT: Palette = {
  page: '#E3E9EF',
  surface: '#FFFFFF',
  surface2: '#F1F5F9',
  line: '#DCE4EC',
  line2: '#C8D3DE',
  ink: '#0E1418',
  ink2: '#41505E',
  muted: '#55636F',
  accent: '#0B6B58',
  accentInk: '#075247',
  accentSoft: '#E2F0EB',
  danger: '#B42318',
  dangerSoft: '#FDECEA',
  onAccent: '#FFFFFF',
  heroTop: '#0F7A63',
  heroBottom: '#075247',
  heroInk: '#FFFFFF',
  heroInkDim: 'rgba(255,255,255,0.76)',
  glass: 'rgba(255,255,255,0.66)',
  glassTint: 'light',
  glassLine: 'rgba(255,255,255,0.85)',
  highlight: 'rgba(255,255,255,0.95)',
  ambient: 'rgba(47,111,237,0.055)',
  scrim: 'rgba(14,20,24,0.42)',
};

export const DARK: Palette = {
  page: '#070B10',
  surface: '#161F2A',
  surface2: '#212D3B',
  line: '#26323F',
  line2: '#334252',
  ink: '#E9EEF4',
  ink2: '#C2CCD8',
  muted: '#93A1B0',
  accent: '#4FBFA8',
  accentInk: '#7FD4C2',
  accentSoft: '#0F2A26',
  danger: '#F0857B',
  dangerSoft: '#2A1715',
  onAccent: '#06110F',
  heroTop: '#0C6B57',
  heroBottom: '#04382D',
  heroInk: '#FFFFFF',
  heroInkDim: 'rgba(255,255,255,0.72)',
  glass: 'rgba(18,26,35,0.58)',
  glassTint: 'dark',
  glassLine: 'rgba(255,255,255,0.12)',
  highlight: 'rgba(255,255,255,0.09)',
  ambient: 'rgba(79,191,168,0.07)',
  scrim: 'rgba(4,7,10,0.55)',
};

/** ألوان التصنيفات السبعة، لكل وضع نسختها. مقيسة على سطح الكارت. */
const CAT_LIGHT: Record<string, string> = {
  'c-mowaslat': '#2F6FED',
  'c-akl': '#B0521F',
  'c-beit': '#0B6B58',
  'c-mobile': '#6A4FC7',
  'c-shakhsi': '#B4407B',
  'c-tahweesh': '#2F7A2B',
  'c-okhra': '#64748B',
  'c-salary': '#0E7C86',
  'c-freelance': '#0E7C86',
  'c-inc-okhra': '#0E7C86',
};

const CAT_DARK: Record<string, string> = {
  'c-mowaslat': '#7FA6FF',
  'c-akl': '#E8935C',
  'c-beit': '#54C4AC',
  'c-mobile': '#A992F0',
  'c-shakhsi': '#E58BB4',
  'c-tahweesh': '#7DC96F',
  'c-okhra': '#9FB0C2',
  'c-salary': '#5FC9D6',
  'c-freelance': '#5FC9D6',
  'c-inc-okhra': '#5FC9D6',
};

/** مقياس المسافات */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const radius = {
  xl: 26,
  lg: 20,
  md: 14,
  sm: 10,
  pill: 999,
} as const;

export const type = {
  display: 40,
  displayLong: 32,
  displayXLong: 25,
  h1: 19,
  h2: 17,
  body: 16,
  bodySm: 15,
  small: 13,
  tiny: 12,
} as const;

export interface Theme {
  c: Palette;
  dark: boolean;
  space: typeof space;
  radius: typeof radius;
  type: typeof type;
  /** لون التصنيف حسب الـ id */
  cat: (id: string) => string;
  /** نفس اللون بشفافية خفيفة لخلفية الشيبس */
  catSoft: (id: string) => string;
  /** جراديينت كارت الشهر */
  hero: [string, string];
  /** ظل الكارت: ملوّن في النهاري، أسود عميق في الليلي */
  shadow: ViewStyle;
}

const ThemeContext = createContext<Theme>({
  c: LIGHT,
  dark: false,
  space,
  radius,
  type,
  cat: (id) => CAT_LIGHT[id] ?? LIGHT.accent,
  catSoft: (id) => `${CAT_LIGHT[id] ?? LIGHT.accent}1F`,
  hero: [LIGHT.heroTop, LIGHT.heroBottom],
  shadow: {},
});

export function ThemeProvider({
  pref,
  children,
}: {
  pref: ThemePref;
  children: React.ReactNode;
}) {
  const scheme = useColorScheme();
  const dark = pref === 'dark' || (pref === 'auto' && scheme === 'dark');
  const value = useMemo<Theme>(() => {
    const c = dark ? DARK : LIGHT;
    const table = dark ? CAT_DARK : CAT_LIGHT;
    return {
      c,
      dark,
      space,
      radius,
      type,
      cat: (id: string) => table[id] ?? c.accent,
      catSoft: (id: string) => `${table[id] ?? c.accent}22`,
      hero: [c.heroTop, c.heroBottom],
      shadow: dark
        ? { shadowColor: '#000000', shadowOpacity: 0.55, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 8 }
        : { shadowColor: '#1B3A5C', shadowOpacity: 0.13, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
    };
  }, [dark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/** ظل الكارت — سيبنا الاسم ده عشان أي كود قديم بيستخدمه */
export function cardShadow(dark: boolean) {
  return dark
    ? { elevation: 8, shadowColor: '#000000', shadowOpacity: 0.55, shadowRadius: 18, shadowOffset: { width: 0, height: 10 } }
    : { elevation: 4, shadowColor: '#1B3A5C', shadowOpacity: 0.13, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } };
}
