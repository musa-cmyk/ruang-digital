/**
 * @file packages/ui/src/tokens/radius.ts
 * @description Restrained geometric border radius tokens for Ruang Digital
 * Values: 6px, 10px, 12px, 16px
 */

export const radius = {
  none: '0px',
  sm: '6px',
  md: '10px',
  lg: '12px',
  xl: '16px',
  full: '9999px',
} as const;

export type RadiusToken = typeof radius;
