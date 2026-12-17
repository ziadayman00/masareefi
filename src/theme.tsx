import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import type { ViewStyle } from 'react-native';
import type { ThemePref } from './domain/types';

/**
 * نظام التصميم المعتمد (الشاشات الخمسة اللي اتوافق عليها):
 * مفيش كروت ولا حدود. النص عايم على خلفية ناعمة فيها توهج كريمي ومَنتي،
 * والفصل بالمساحة والخطوط الشعرية. الأزرار حبّة سودا، والأرقام كبيرة ومركّزة.
 * كل قيمة اتاخدت من الـPNG المعتمد (1179×2556 = 3× على 393×852 نقطة).
 */
export interface Palette {
  page: string;
  /** توهجات الخلفية: كريمي + منت + أساس */
  bgA: string;
  bgB: string;
  bgC: string;
  surface: string;
  surface2: string;
  line: string;
  line2: string;
  /** مسار شريط التقدم: أوضح من الخط العادي، لأن 2px باهت مش بيتشاف */
  track: string;
  ink: string;
  ink2: string;
  muted: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  onAccent: string;
  heroTop: string;
  heroBottom: string;
  heroInk: string;
  heroInkDim: string;
  glass: string;
  glassTint: 'light' | 'dark';
  glassLine: string;
  highlight: string;
  ambient: string;
  shelfTop: string;
  shelfBottom: string;
  pool: string;
  scrim: string;
}

export const LIGHT: Palette = {
  page: '#F1F2EF',
  bgA: '#EFEBE4', // كريمي — فوق يمين
  bgB: '#DDE8E4', // منت — فوق شمال
  bgC: '#F2F4F1',
  surface: '#FFFFFF',
  surface2: '#EDF0EC',
  line: '#E2E6E1',
  line2: '#D5DAD4',
  track: '#E2E6E1',
  ink: '#0B0D0C',
  ink2: '#3A403B',
  muted: '#767D77',
  accent: '#0B0D0C',
  accentInk: '#000000',
  accentSoft: '#E8ECE7',
  danger: '#B42318',
  dangerSoft: '#FDECEA',
  onAccent: '#FFFFFF',
  heroTop: '#EFF2ED',
  heroBottom: '#E7ECE7',
  heroInk: '#0B0D0C',
  heroInkDim: 'rgba(11,13,12,0.55)',
  glass: 'rgba(255,255,255,0.66)',
  glassTint: 'light',
  glassLine: 'rgba(255,255,255,0.85)',
  highlight: 'rgba(255,255,255,0.95)',
  ambient: 'rgba(18,60,48,0.05)',
  shelfTop: '#FFFFFF',
  shelfBottom: '#F7F8F5',
  pool: 'rgba(255,255,255,0.55)',
  scrim: 'rgba(11,13,12,0.35)',
};

export const DARK: Palette = {
  page: '#0A0E0C',
  bgA: '#0E2826', // توهج أخضر غامق — فوق شمال
  bgB: '#041A15',
  bgC: '#090D0B',
  surface: '#141A16',
  surface2: '#1A211C',
  line: 'rgba(255,255,255,0.10)',
  line2: 'rgba(255,255,255,0.16)',
  track: 'rgba(255,255,255,0.36)',
  ink: '#F2F4F1',
  ink2: '#C3C9C3',
  muted: '#8E958F',
  accent: '#F2F4F1',
  accentInk: '#FFFFFF',
  accentSoft: 'rgba(255,255,255,0.10)',
  danger: '#F0857B',
  dangerSoft: 'rgba(240,133,123,0.14)',
  onAccent: '#0B0D0C',
  heroTop: '#16241D',
  heroBottom: '#0B120E',
  heroInk: '#F2F4F1',
  heroInkDim: 'rgba(242,244,241,0.6)',
  glass: 'rgba(18,24,20,0.62)',
  glassTint: 'dark',
  glassLine: 'rgba(255,255,255,0.12)',
  highlight: 'rgba(255,255,255,0.10)',
  ambient: 'rgba(120,200,170,0.06)',
  shelfTop: '#161D18',
  shelfBottom: '#10150F',
  pool: 'rgba(255,255,255,0.04)',
  scrim: 'rgba(0,0,0,0.5)',
};

/**
 * التصنيفات في التصميم المعتمد كلها حبر واحد — التمييز بالاسم والترتيب مش باللون.
 * سايبين الخريطة عشان لو رجع يقول عايز ألوان تاني، بيتغيّر من هنا بس.
 */
const CAT_LIGHT: Record<string, string> = {
  'c-mowaslat': '#0B0D0C',
  'c-akl': '#0B0D0C',
  'c-beit': '#0B0D0C',
  'c-mobile': '#0B0D0C',
  'c-shakhsi': '#0B0D0C',
  'c-tahweesh': '#0B0D0C',
  'c-okhra': '#0B0D0C',
  'c-salary': '#0B0D0C',
  'c-freelance': '#0B0D0C',
  'c-inc-okhra': '#0B0D0C',
};

const CAT_DARK: Record<string, string> = {
  'c-mowaslat': '#F2F4F1',
  'c-akl': '#F2F4F1',
  'c-beit': '#F2F4F1',
  'c-mobile': '#F2F4F1',
  'c-shakhsi': '#F2F4F1',
  'c-tahweesh': '#F2F4F1',
  'c-okhra': '#F2F4F1',
  'c-salary': '#F2F4F1',
  'c-freelance': '#F2F4F1',
  'c-inc-okhra': '#F2F4F1',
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
  xl: 30,
  lg: 22,
  md: 14,
  sm: 10,
  pill: 999,
} as const;

/** المقاسات من الـPNG: الرقم الكبير 62، اسم البند 26، النص 15 */
export const type = {
  display: 62,
  displayLong: 48,
  displayXLong: 34,
  h1: 26,
  h2: 20,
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
  cat: (id: string) => string;
  catSoft: (id: string) => string;
  hero: [string, string];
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
  const system = useColorScheme();
  const dark = pref === 'dark' || (pref === 'auto' && system === 'dark');
  const value = useMemo<Theme>(() => {
    const c = dark ? DARK : LIGHT;
    const cats = dark ? CAT_DARK : CAT_LIGHT;
    return {
      c,
      dark,
      space,
      radius,
      type,
      cat: (id) => cats[id] ?? c.accent,
      catSoft: (id) => `${cats[id] ?? c.accent}1A`,
      hero: [c.heroTop, c.heroBottom],
      shadow: {},
    };
  }, [dark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
