/**
 * @file packages/ui/src/index.ts
 * @description Foundation shared UI export boundary for Ruang Digital
 */

export * from './tokens';
export * from './lib';
export * from './components';

import { colors } from './tokens/colors';

/**
 * Consolidated legacy theme colors mapping directly to approved design tokens
 */
export const THEME_COLOR_NAMES = {
  NAVY_SURFACE: colors.surface.default,
  GRAPHITE_BASE: colors.background,
  ELECTRIC_LIME: colors.accent.default,
} as const;
