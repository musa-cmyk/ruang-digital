/**
 * @file apps/owner/src/lib/supabase/server.ts
 * @description Server-side Supabase client for Ruang Digital Owner application
 */

import { createServerClient } from '@supabase/ssr';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { getSupabaseEnv } from '../env';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@ruang-digital/types';
import { REMEMBER_COOKIE, authCookieOptions, isRemembered } from './remember';

/**
 * Creates a server-side Supabase client using Next.js cookies API.
 * Compatible with Next.js 15 Server Components, Server Actions, and Route Handlers.
 * Shared within one server render only; React never reuses it across requests or users.
 */
export const createClient = cache(async (): Promise<SupabaseClient<Database>> => {
  const cookieStore = await cookies();
  const { url, anonKey } = getSupabaseEnv();

  return createServerClient<Database>(url, anonKey, {

    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        const remembered = isRemembered(cookieStore.get(REMEMBER_COOKIE)?.value);
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, authCookieOptions(options, remembered))
          );
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if middleware is refreshing user sessions.
        }
      },
    },
  });
});
