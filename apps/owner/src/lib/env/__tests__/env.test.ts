import { describe, it } from 'node:test';
import assert from 'node:assert';
import { isSupabaseConfigured, getSupabaseEnv } from '../index';

describe('Supabase Environment Validation', () => {
  it('identifies unconfigured environment when variables are missing', () => {
    const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const origKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    try {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      assert.strictEqual(isSupabaseConfigured(), false);
      assert.throws(() => getSupabaseEnv(), /Missing required environment variable/);
    } finally {
      if (origUrl) process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
      if (origKey) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origKey;
    }
  });

  it('validates environment when variables are present', () => {
    const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const origKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    try {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';

      assert.strictEqual(isSupabaseConfigured(), true);
      const env = getSupabaseEnv();
      assert.strictEqual(env.url, 'https://example.supabase.co');
      assert.strictEqual(env.anonKey, 'test-anon-key');
    } finally {
      if (origUrl) {
        process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
      } else {
        delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      }
      if (origKey) {
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origKey;
      } else {
        delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      }
    }
  });
});
