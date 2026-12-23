/**
 * @file apps/owner/src/lib/supabase/client.ts
 * @description Browser-side Supabase client for Ruang Digital Owner application
 */

import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr';
import { getSupabaseEnv, isSupabaseConfigured } from '../env';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@ruang-digital/types';
import { REMEMBER_COOKIE, authCookieOptions, isRemembered } from './remember';

let browserClient: SupabaseClient<Database> | null = null;

/**
 * Creates or retrieves the singleton browser Supabase client.
 * Uses only public NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
 * Never accesses or stores service_role credentials.
 */
export function createClient(): SupabaseClient<Database> {
  if (browserClient) {
    return browserClient;
  }

  const { url, anonKey } = getSupabaseEnv();
  browserClient = createBrowserClient<Database>(url, anonKey, {
    cookies: {
      getAll: () => parseCookieHeader(document.cookie).map(({ name, value }) => ({ name, value: value ?? '' })),
      setAll(cookiesToSet) {
        const remembered = isRemembered(parseCookieHeader(document.cookie).find(({ name }) => name === REMEMBER_COOKIE)?.value);
        cookiesToSet.forEach(({ name, value, options }) => {
          document.cookie = serializeCookieHeader(name, value, authCookieOptions(options, remembered));
        });
      },
    },
  });
  return browserClient;
}


export { isSupabaseConfigured };
