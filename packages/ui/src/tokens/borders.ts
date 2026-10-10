/**
 * @file packages/ui/src/tokens/borders.ts
 * @description Subtle border system tokens for Ruang Digital
 */

export const borders = {
  widths: {
    none: '0px',
    default: '1px',
    thick: '2px',
  },
  styles: {
    solid: 'solid',
    dashed: 'dashed',
  },
} as const;

export type BordersToken = typeof borders;
