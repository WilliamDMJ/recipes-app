import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SystemUI from 'expo-system-ui';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

// Design option A, "Fresh & friendly" (chosen by William).
export const lightColors = {
  background: '#F4F8F2',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF4EE',
  text: '#1C2B22',
  /** Long reading text, such as recipe steps. */
  body: '#2B3A30',
  textMuted: '#4A5D50',
  accent: '#2E7D4F',
  /** Green for strong text and small labels. */
  accentDark: '#1F5A38',
  /** Deep green behind white text. */
  accentDeep: '#1F5A38',
  accentBorder: '#9DBFA4',
  /** Text and icons on accent, accentDeep and alarm backgrounds. */
  onAccent: '#FFFFFF',
  warnBg: '#FDECEA',
  warnText: '#A8362B',
  /** A ringing timer. */
  alarm: '#A8362B',
  // "Use it up first": food to eat soon.
  soonBg: '#FFF4DE',
  soonBorder: '#E9B65C',
  soonText: '#7A4E00',
  /** Filled heart on saved recipes. */
  favorite: '#E0475B',
  /** Dims the screen behind a bottom sheet. */
  overlay: 'rgba(28, 43, 34, 0.4)',
};

export type Colors = typeof lightColors;

// The same greens at night: deep green-black surfaces, softer text, a slightly brighter accent.
export const darkColors: Colors = {
  background: '#0E1611',
  surface: '#18241D',
  surfaceMuted: '#223229',
  text: '#E8F1EA',
  body: '#D3DFD6',
  textMuted: '#A2B5A8',
  accent: '#3A9763',
  accentDark: '#8FD3A8',
  accentDeep: '#236040',
  accentBorder: '#3F6B4E',
  onAccent: '#FFFFFF',
  warnBg: '#3A1E1B',
  warnText: '#F29388',
  alarm: '#C2453A',
  soonBg: '#33290F',
  soonBorder: '#9C7530',
  soonText: '#F2C36B',
  favorite: '#F0657A',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const radius = { card: 24, pill: 22 };

/** "system" follows the phone's own light or dark setting. */
export type ThemeMode = 'system' | 'light' | 'dark';
export type Scheme = 'light' | 'dark';

const KEY = 'theme_mode_v1';

type Theme = { colors: Colors; scheme: Scheme; mode: ThemeMode; setMode: (mode: ThemeMode) => void };

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark' || saved === 'system') setModeState(saved);
      })
      .catch(() => {});
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(KEY, next).catch(() => {});
  }, []);

  const scheme: Scheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const colors = scheme === 'dark' ? darkColors : lightColors;

  // The window behind the screens, seen during transitions and under the keyboard.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors.background]);

  const value = useMemo<Theme>(() => ({ colors, scheme, mode, setMode }), [colors, scheme, mode, setMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside ThemeProvider');
  return theme;
}

/**
 * Styles that depend on the theme colours. Call the returned hook inside a component:
 * `const useStyles = makeStyles((colors) => StyleSheet.create({ ... }))`, then `const styles = useStyles()`.
 */
export function makeStyles<T>(build: (colors: Colors) => T) {
  const cache = new Map<Colors, T>();
  return function useStyles(): T {
    const { colors } = useTheme();
    let styles = cache.get(colors);
    if (!styles) {
      styles = build(colors);
      cache.set(colors, styles);
    }
    return styles;
  };
}
