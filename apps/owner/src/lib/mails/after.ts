import { after } from 'next/server';
import type { CrmResult } from '@ruang-digital/types';
import { dueMails, sendDue } from './service';

/** For actions that change money or work: the receipt is there when the page comes back, the emails follow by themselves. */
export async function withMails<T>(work: Promise<CrmResult<T>>): Promise<CrmResult<T>> {
  const result = await work;
  if (result.success) { const ids = await dueMails(); if (ids.length) after(() => sendDue(ids)); }
  return result;
}
