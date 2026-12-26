'use server';

import { revalidatePath } from 'next/cache';
import type { TestimonialInput } from '@ruang-digital/business';
import type { CrmResult } from '@ruang-digital/types';
import * as service from './service';

async function refreshed<T>(work: Promise<CrmResult<T>>): Promise<CrmResult<T>> {
  const result = await work;
  if (result.success) revalidatePath('/projects/testimonials');
  return result;
}

export async function requestTestimonialAction(name: string) { return refreshed(service.requestTestimonial(name)); }
export async function saveTestimonialAction(id: string | null, input: TestimonialInput, allowed: boolean) { return refreshed(service.saveTestimonial(id, input, allowed)); }
export async function publishTestimonialAction(id: string, published: boolean) { return refreshed(service.publishTestimonial(id, published)); }
export async function deleteTestimonialAction(id: string) { return refreshed(service.deleteTestimonial(id)); }
