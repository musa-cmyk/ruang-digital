/**
 * @file packages/ui/src/tokens/motion.ts
 * @description Restrained motion timing and easing tokens for Ruang Digital
 * Timing: 120ms – 220ms
 */

export const motion = {
  durations: {
    fast: '120ms',
    normal: '180ms',
    relaxed: '220ms',
  },
  easings: {
    default: 'cubic-bezier(0.16, 1, 0.3, 1)',
    linear: 'linear',
    in: 'cubic-bezier(0.4, 0, 1, 1)',
    out: 'cubic-bezier(0, 0, 0.2, 1)',
    inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
} as const;

export type MotionToken = typeof motion;
