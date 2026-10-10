/**
 * @file packages/ui/src/tokens/index.ts
 * @description Single source of truth for Ruang Digital design tokens
 */

import { colors, darkColors, lightColors, themeColors, type ColorsToken, type ColorPalette } from './colors';
import { typography, type TypographyToken } from './typography';
import { spacing, type SpacingToken } from './spacing';
import { radius, type RadiusToken } from './radius';
import { borders, type BordersToken } from './borders';
import { shadows, type ShadowsToken } from './shadows';
import { motion, type MotionToken } from './motion';
import { breakpoints, type BreakpointsToken } from './breakpoints';

export const tokens = {
  colors,
  darkColors,
  lightColors,
  themeColors,
  typography,
  spacing,
  radius,
  borders,
  shadows,
  motion,
  breakpoints,
} as const;

export type DesignTokens = typeof tokens;

export {
  colors,
  darkColors,
  lightColors,
  themeColors,
  type ColorsToken,
  type ColorPalette,
  typography,
  type TypographyToken,
  spacing,
  type SpacingToken,
  radius,
  type RadiusToken,
  borders,
  type BordersToken,
  shadows,
  type ShadowsToken,
  motion,
  type MotionToken,
  breakpoints,
  type BreakpointsToken,
};
