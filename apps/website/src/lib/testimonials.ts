import { unstable_cache } from 'next/cache';
import type { TestimonialInput } from '@ruang-digital/business';
import { callDatabase } from './database';

export interface Testimonial { id: string; quote: string; author_name: string; author_role: string | null; avatar: string; work_id?: string | null }

const load = unstable_cache(() => callDatabase<Testimonial[]>('get_public_testimonials', {}), ['testimonials-2'], { revalidate: 300 });

/** Published by the owner only. A failed refresh throws, so visitors keep the last good page. */
export async function getTestimonials(): Promise<Testimonial[]> {
  try { return await load(); } catch (error) {
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw error;
    console.error('testimonials_unavailable_at_build', error instanceof Error ? error.message : 'unknown');
    return [];
  }
}

export const submitReview = (id: string, input: TestimonialInput, about: string, ipHash: string) => callDatabase<'ACCEPTED' | 'RATE_LIMITED'>('submit_visitor_testimonial', { p_submission_id: id, p_name: input.name, p_role: input.role, p_quote: input.quote, p_avatar: input.avatar, p_about: about, p_ip_hash: ipHash });
export const getTestimonialRequest = (token: string) => callDatabase<{ recipient_name: string; state: 'OPEN' | 'SENT' } | null>('get_testimonial_request', { p_token: token });
export const submitTestimonial = (token: string, input: TestimonialInput) => callDatabase<'OK' | 'SENT' | 'UNKNOWN'>('submit_testimonial', { p_token: token, p_name: input.name, p_role: input.role, p_quote: input.quote, p_avatar: input.avatar });
