/**
 * @file packages/config/src/index.ts
 * @description Foundation shared system configuration for Ruang Digital
 */

/**
 * Public configuration constants safe for client bundles and public website
 */
export const PUBLIC_CONFIG = {
  APP_NAME: 'Ruang Digital',
  LOCALE: 'id-ID',
  TIMEZONE: 'Asia/Jakarta',
  CURRENCY: 'IDR',
} as const;

/**
 * System defaults for internal workspace configuration
 */
export const SYSTEM_DEFAULTS = {
  ...PUBLIC_CONFIG,
  OPERATIONAL_ROLE: 'OWNER',
  CANONICAL_REVISION_LIMIT: 3,
} as const;

export const CANONICAL_REVISION_LIMIT = 3;

