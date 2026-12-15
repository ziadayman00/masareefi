import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import type { ThemePref } from './domain/types';

/**
 * نظام التصميم: رمادي بارد + أبيض، وأكسنت واحد (أخضر مزرق) بيظهر بس
 * لما يكون ليه معنى. كل المسافات من مقياس واحد.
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
}

export const LIGHT: Palette = {
  page: '#F4F5F7',
  surface: '#FFFFFF',
  surface2: '#FAFBFC',
  line: '#E4E7EC',
  line2: '#D5DAE1',
  ink: '#0F1419',
  ink2: '#475467',
  muted: '#6B7785',
  accent: '#0E6B5B',
  accentInk: '#0A5446',
  accentSoft: '#E9F3F1',
  danger: '#B42318',
  dangerSoft: '#FDECEA',
  onAccent: '#FFFFFF',
};

export const DARK: Palette = {
  page: '#0B0F14',
  surface: '#141A21',
  surface2: '#10161C',
  line: '#232C36',
  line2: '#2E3946',
  ink: '#E9EEF4',
  ink2: '#B3BECB',
  muted: '#8A97A6',
  accent: '#4FBFA8',
  accentInk: '#7FD4C2',
  accentSoft: '#122A26',
  danger: '#F0857B',
  dangerSoft: '#2A1715',
  onAccent: '#08110F',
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
  xl: 22,
  lg: 18,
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
}

const ThemeContext = createContext<Theme>({ c: LIGHT, dark: false, space, radius, type });

export function ThemeProvider({
  pref,
  children,
}: {
  pref: ThemePref;
  children: React.ReactNode;
}) {
  const scheme = useColorScheme();
  const dark = pref === 'dark' || (pref === 'auto' && scheme === 'dark');
  const value = useMemo<Theme>(
    () => ({ c: dark ? DARK : LIGHT, dark, space, radius, type }),
    [dark],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/** ظل خفيف للكروت (أندرويد) */
export function cardShadow(dark: boolean) {
  return dark
    ? { elevation: 0, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } }
    : { elevation: 0, shadowColor: '#101828', shadowOpacity: 0.05, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } };
}
