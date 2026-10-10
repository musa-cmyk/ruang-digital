/**
 * @file apps/owner/src/styles/theme-bridge.ts
 * @description CSS Variable Bridge connecting @ruang-digital/ui tokens to Owner App semantic CSS custom properties
 *
 * Source of truth: @ruang-digital/ui
 * Supports Dark and Light themes mapped to identical semantic variable keys.
 */

import { tokens, type ColorPalette } from '@ruang-digital/ui';

/**
 * Builds CSS variable mappings for a given theme palette
 */
export function getOwnerCssVariables(colorPalette: ColorPalette) {
  return {
    // Canvas & Core
    '--rd-background': colorPalette.background,
    '--rd-foreground': colorPalette.foreground,

    // Surfaces & Elevations
    '--rd-surface': colorPalette.surface.default,
    '--rd-surface-elevated': colorPalette.surface.elevated,
    '--rd-surface-overlay': colorPalette.surface.overlay,

    // Borders
    '--rd-border': colorPalette.border.default,
    '--rd-border-subtle': colorPalette.border.subtle,
    '--rd-border-focus': colorPalette.border.focus,

    // Muted
    '--rd-muted': colorPalette.muted.default,
    '--rd-muted-foreground': colorPalette.muted.foreground,

    // Accent
    '--rd-accent': colorPalette.accent.default,
    '--rd-accent-foreground': colorPalette.accent.foreground,

    // Status
    '--rd-success': colorPalette.status.success,
    '--rd-warning': colorPalette.status.warning,
    '--rd-danger': colorPalette.status.danger,
    '--rd-info': colorPalette.status.info,

    // Typography
    '--rd-font-sans': tokens.typography.fonts.sans,
    '--rd-font-mono': tokens.typography.fonts.mono,

    // Radius
    '--rd-radius-sm': tokens.radius.sm,
    '--rd-radius-md': tokens.radius.md,
    '--rd-radius-lg': tokens.radius.lg,
    '--rd-radius-xl': tokens.radius.xl,

    // Shadows
    '--rd-shadow-sm': tokens.shadows.sm,
    '--rd-shadow-md': tokens.shadows.md,
    '--rd-shadow-lg': tokens.shadows.lg,

    // Motion
    '--rd-motion-fast': tokens.motion.durations.fast,
    '--rd-motion-normal': tokens.motion.durations.normal,
    '--rd-motion-relaxed': tokens.motion.durations.relaxed,
  } as const;
}

export const ownerDarkCssVariables = getOwnerCssVariables(tokens.darkColors);
export const ownerLightCssVariables = getOwnerCssVariables(tokens.lightColors);

// Retain ownerCssVariables for backwards-compatibility
export const ownerCssVariables = ownerDarkCssVariables;
export type OwnerCssVariableKey = keyof typeof ownerCssVariables;

/**
 * Formats the CSS custom properties into :root, html[data-theme="dark"], and html[data-theme="light"]
 */
export function generateRootVariablesCss(): string {
  const darkEntries = Object.entries(ownerDarkCssVariables)
    .map(([property, value]) => `  ${property}: ${value};`)
    .join('\n');

  const lightColorOnlyEntries = [
    `  color-scheme: light;`,
    `  --rd-background: ${tokens.lightColors.background};`,
    `  --rd-foreground: ${tokens.lightColors.foreground};`,
    `  --rd-surface: ${tokens.lightColors.surface.default};`,
    `  --rd-surface-elevated: ${tokens.lightColors.surface.elevated};`,
    `  --rd-surface-overlay: ${tokens.lightColors.surface.overlay};`,
    `  --rd-border: ${tokens.lightColors.border.default};`,
    `  --rd-border-subtle: ${tokens.lightColors.border.subtle};`,
    `  --rd-border-focus: ${tokens.lightColors.border.focus};`,
    `  --rd-muted: ${tokens.lightColors.muted.default};`,
    `  --rd-muted-foreground: ${tokens.lightColors.muted.foreground};`,
    `  --rd-accent: ${tokens.lightColors.accent.default};`,
    `  --rd-accent-foreground: ${tokens.lightColors.accent.foreground};`,
    `  --rd-success: ${tokens.lightColors.status.success};`,
    `  --rd-warning: ${tokens.lightColors.status.warning};`,
    `  --rd-danger: ${tokens.lightColors.status.danger};`,
    `  --rd-info: ${tokens.lightColors.status.info};`,
  ].join('\n');

  return `:root, html[data-theme="dark"] {\n  color-scheme: dark;\n${darkEntries}\n}\n\nhtml[data-theme="light"] {\n${lightColorOnlyEntries}\n}`;
}
