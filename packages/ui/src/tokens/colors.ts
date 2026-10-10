/**
 * @file packages/ui/src/tokens/colors.ts
 * @description Approved Neo Control System color tokens for Ruang Digital
 *
 * Dark-first developer business management platform.
 * Supports dual-theme architecture:
 * - Dark: Near-black / Deep navy (#080B10) with graphite surfaces and electric lime accent
 * - Light: Professional off-white canvas (#F7F9F6) with crisp white cards and restrained lime accent
 */

export const darkColors = {
  // Background & Core Canvas
  background: '#080B10',
  foreground: '#F1F5F9',

  // Surfaces & Elevations
  surface: {
    default: '#0D1117', // Surface 1
    elevated: '#11161D', // Surface 2
    overlay: '#171D26', // Surface 3
  },

  // Borders & Dividers
  border: {
    default: '#1F2937',
    subtle: '#161F2E',
    focus: '#B7F34A',
  },

  // Muted & Neutral
  muted: {
    default: '#171D26',
    foreground: '#94A3B8',
  },

  // Accent (Neo Lime)
  accent: {
    default: '#B7F34A',
    foreground: '#080B10',
    subtle: 'rgba(183, 243, 74, 0.12)',
  },

  // Semantic Status Roles
  status: {
    success: '#22C55E',
    successForeground: '#052E16',
    warning: '#F59E0B',
    warningForeground: '#451A03',
    danger: '#EF4444',
    dangerForeground: '#450A0A',
    info: '#38BDF8',
    infoForeground: '#082F49',
  },
} as const;

export const lightColors = {
  // Background & Core Canvas
  background: '#F7F9F6',
  foreground: '#0F1720',

  // Surfaces & Elevations
  surface: {
    default: '#FFFFFF', // Surface 1
    elevated: '#F0F3ED', // Surface 2
    overlay: '#E8EDE5', // Surface 3
  },

  // Borders & Dividers
  border: {
    default: '#D6DDD2',
    subtle: '#E5EAE2',
    focus: '#7EA82F',
  },

  // Muted & Neutral
  muted: {
    default: '#EDF1EA',
    foreground: '#64748B',
  },

  // Accent (Neo Lime)
  accent: {
    default: '#B7F34A',
    foreground: '#080B10',
    subtle: 'rgba(183, 243, 74, 0.12)',
  },

  // Semantic Status Roles
  status: {
    success: '#15803D',
    successForeground: '#FFFFFF',
    warning: '#B45309',
    warningForeground: '#FFFFFF',
    danger: '#DC2626',
    dangerForeground: '#FFFFFF',
    info: '#0369A1',
    infoForeground: '#FFFFFF',
  },
} as const;

export const themeColors = {
  dark: darkColors,
  light: lightColors,
} as const;

export const colors = {
  ...darkColors,
  dark: darkColors,
  light: lightColors,
} as const;

export interface ThemeColorPalette {
  readonly background: string;
  readonly foreground: string;
  readonly surface: {
    readonly default: string;
    readonly elevated: string;
    readonly overlay: string;
  };
  readonly border: {
    readonly default: string;
    readonly subtle: string;
    readonly focus: string;
  };
  readonly muted: {
    readonly default: string;
    readonly foreground: string;
  };
  readonly accent: {
    readonly default: string;
    readonly foreground: string;
    readonly subtle: string;
  };
  readonly status: {
    readonly success: string;
    readonly successForeground: string;
    readonly warning: string;
    readonly warningForeground: string;
    readonly danger: string;
    readonly dangerForeground: string;
    readonly info: string;
    readonly infoForeground: string;
  };
}

export type ColorPalette = ThemeColorPalette;
export type ColorsToken = typeof colors;

