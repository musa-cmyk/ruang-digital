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

export async function requestTestimonialAction(name: string, projectId: string | null, workId: string | null) { return refreshed(service.requestTestimonial(name, projectId, workId)); }
export async function saveTestimonialAction(id: string | null, input: TestimonialInput, allowed: boolean, workId: string | null) { return refreshed(service.saveTestimonial(id, input, allowed, workId)); }
export async function publishTestimonialAction(id: string, published: boolean) { return refreshed(service.publishTestimonial(id, published)); }
export async function deleteTestimonialAction(id: string) { return refreshed(service.deleteTestimonial(id)); }
