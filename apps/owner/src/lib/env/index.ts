/**
 * @file apps/owner/src/lib/env/index.ts
 * @description Typed environment validation layer for Ruang Digital Owner application
 */

export interface SupabaseEnv {
  url: string;
  anonKey: string;
}

/**
 * Checks whether the required public Supabase environment variables are configured.
 */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && key && url.length > 0 && key.length > 0);
}

/**
 * Validates and returns the public Supabase configuration.
 * Throws explicit, safe errors if required variables are missing without exposing secret values.
 */
export function getSupabaseEnv(): SupabaseEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url) {
    throw new Error(
      'Missing required environment variable: NEXT_PUBLIC_SUPABASE_URL. Please set it in your environment.'
    );
  }

  if (!anonKey) {
    throw new Error(
      'Missing required environment variable: NEXT_PUBLIC_SUPABASE_ANON_KEY. Please set it in your environment.'
    );
  }

  return {
    url,
    anonKey,
  };
}
