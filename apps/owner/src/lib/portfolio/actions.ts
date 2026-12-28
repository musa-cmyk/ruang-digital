'use server';

import { revalidatePath } from 'next/cache';
import type { CrmResult } from '@ruang-digital/types';
import * as opinions from './opinions';
import * as service from './service';

async function refreshed<T>(work: Promise<CrmResult<T>>): Promise<CrmResult<T>> {
  const result = await work;
  if (result.success) revalidatePath('/projects/portfolio');
  return result;
}

export async function savePortfolioAction(id: string | null, input: service.PortfolioInput) { return refreshed(service.savePortfolio(id, input)); }
export async function publishPortfolioAction(id: string, published: boolean) { return refreshed(service.publishPortfolio(id, published)); }
export async function featurePortfolioAction(id: string, featured: boolean) { return refreshed(service.featurePortfolio(id, featured)); }
export async function deletePortfolioAction(id: string) { return refreshed(service.deletePortfolio(id)); }
export async function setFeedbackStatusAction(id: string, status: 'NEW' | 'DONE') { return refreshed(opinions.setFeedbackStatus(id, status === 'DONE' ? 'DONE' : 'NEW')); }
export async function deleteFeedbackAction(id: string) { return refreshed(opinions.deleteFeedback(id)); }
