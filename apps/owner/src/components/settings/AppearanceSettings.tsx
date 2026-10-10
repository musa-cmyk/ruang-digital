'use client';

/**
 * @file apps/owner/src/components/settings/AppearanceSettings.tsx
 * @description Appearance & Theme settings component for Ruang Digital Owner application
 */

import * as React from 'react';
import { useTheme, type ThemePreference } from '@/components/theme';
import { cn } from '@ruang-digital/ui/lib/utils';

interface ThemeOption {
  value: ThemePreference;
  title: string;
  description: string;
}

const THEME_OPTIONS: readonly ThemeOption[] = [
  {
    value: 'system',
    title: 'System',
    description: 'Mengikuti tema perangkat atau browser.',
  },
  {
    value: 'dark',
    title: 'Dark',
    description: 'Menggunakan tampilan gelap Ruang Digital.',
  },
  {
    value: 'light',
    title: 'Light',
    description: 'Menggunakan tampilan terang Ruang Digital.',
  },
];

export function AppearanceSettings() {
  const { theme, resolvedTheme, setTheme } = useTheme();

  return (
    <fieldset className="space-y-4">
      <legend className="text-xs font-medium text-muted-foreground">
        Pilihan Tema
      </legend>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {THEME_OPTIONS.map((option) => {
          const isSelected = theme === option.value;

          return (
            <label
              key={option.value}
              className={cn(
                'relative flex cursor-pointer flex-col justify-between rounded-lg border p-4 transition-colors duration-fast',
                'has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-primary has-[:focus-visible]:ring-offset-1',
                isSelected
                  ? 'border-primary ring-1 ring-primary/40 bg-primary/5 text-foreground'
                  : 'border-border bg-card text-foreground hover:border-border-focus/60'
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-foreground">
                  {option.title}
                </span>
                <input
                  type="radio"
                  name="rd-theme"
                  value={option.value}
                  checked={isSelected}
                  onChange={() => setTheme(option.value)}
                  className="mt-0.5 size-4 cursor-pointer accent-primary focus-visible:outline-none"
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {option.description}
              </p>
            </label>
          );
        })}
      </div>

      {theme === 'system' && (
        <p
          className="text-xs text-muted-foreground"
          data-testid="system-resolution-indicator"
        >
          Saat ini:{' '}
          <span className="font-medium text-foreground">
            {resolvedTheme === 'dark' ? 'Dark' : 'Light'}
          </span>
        </p>
      )}
    </fieldset>
  );
}
