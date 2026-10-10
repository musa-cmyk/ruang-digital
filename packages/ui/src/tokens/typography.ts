/**
 * @file packages/ui/src/tokens/typography.ts
 * @description Typography tokens for Ruang Digital
 *
 * Primary UI: Geist Sans / compatible modern sans fallback
 * Monospace: Geist Mono / compatible monospace fallback
 */

export const typography = {
  fonts: {
    sans: "var(--font-sans, 'Geist Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif)",
    mono: "var(--font-mono, 'Geist Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace)",
  },
  fontSizes: {
    xs: '0.75rem', // 12px
    sm: '0.875rem', // 14px
    base: '1rem', // 16px
    lg: '1.125rem', // 18px
    xl: '1.25rem', // 20px
    '2xl': '1.5rem', // 24px
    '3xl': '1.875rem', // 30px
    '4xl': '2.25rem', // 36px
  },
  lineHeights: {
    none: '1',
    tight: '1.25',
    snug: '1.375',
    normal: '1.5',
    relaxed: '1.625',
  },
  fontWeights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  letterSpacings: {
    tighter: '-0.03em',
    tight: '-0.015em',
    normal: '0em',
    wide: '0.025em',
  },
} as const;

export type TypographyToken = typeof typography;
