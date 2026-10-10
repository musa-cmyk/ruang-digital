'use client';

/**
 * @file apps/owner/src/components/theme/ThemeProvider.tsx
 * @description Theme context provider managing Dark / Light / System state for Owner App
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  useCallback,
} from 'react';
import { THEME_STORAGE_KEY } from './theme-script';

export type ThemePreference = 'system' | 'dark' | 'light';
export type ResolvedTheme = 'dark' | 'light';

export interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return 'dark';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredPreference(): ThemePreference {
  if (typeof window === 'undefined') {
    return 'system';
  }
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light' || stored === 'system') {
      return stored;
    }
    if (stored !== null) {
      localStorage.setItem(THEME_STORAGE_KEY, 'system');
    }
  } catch {
    // localStorage unavailable or restricted
  }
  return 'system';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>('system');
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>('dark');
  const [mounted, setMounted] = useState(false);

  // Initialize preference and system theme after client mount
  useEffect(() => {
    const initialPreference = getStoredPreference();
    const initialSystem = getSystemTheme();
    setThemeState(initialPreference);
    setSystemTheme(initialSystem);
    setMounted(true);
  }, []);

  // Compute the resolved visual theme ('dark' | 'light')
  const resolvedTheme: ResolvedTheme = useMemo(() => {
    if (theme === 'system') {
      return systemTheme;
    }
    return theme;
  }, [theme, systemTheme]);

  // Synchronize document attribute with resolved theme
  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute('data-theme', resolvedTheme);
  }, [resolvedTheme, mounted]);

  // Listen for operating system color scheme changes when theme is 'system'
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent | { matches: boolean }) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    } else {
      const legacyQuery = mediaQuery as unknown as {
        addListener?: (listener: (e: { matches: boolean }) => void) => void;
        removeListener?: (listener: (e: { matches: boolean }) => void) => void;
      };
      if (typeof legacyQuery.addListener === 'function') {
        legacyQuery.addListener(handleChange);
        return () => legacyQuery.removeListener?.(handleChange);
      }
    }
  }, []);

  // Setter for theme preference
  const setTheme = useCallback((newTheme: ThemePreference) => {
    const validTheme: ThemePreference =
      newTheme === 'dark' || newTheme === 'light' || newTheme === 'system'
        ? newTheme
        : 'system';

    setThemeState(validTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, validTheme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
    }),
    [theme, resolvedTheme, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
