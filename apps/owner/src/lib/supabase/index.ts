/**
 * @file apps/owner/src/lib/supabase/index.ts
 * @description Export barrel for Supabase runtime foundation in Owner app
 */

export * from './client';
export * from './auth';
export { updateSession } from './middleware';
