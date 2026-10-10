/**
 * @file packages/ui/src/tokens/shadows.ts
 * @description Minimal elevation and shadow tokens for Ruang Digital
 * Focuses on restrained developer control center depth without dramatic blur.
 */

export const shadows = {
  none: 'none',
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.4)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.5), 0 2px 4px -2px rgba(0, 0, 0, 0.5)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.6), 0 4px 6px -4px rgba(0, 0, 0, 0.6)',
  accentGlow: '0 0 12px rgba(183, 243, 74, 0.25)',
} as const;

export type ShadowsToken = typeof shadows;
