'use server';

import { after } from 'next/server';
import { redirect } from 'next/navigation';
import { CONTROL_URL, notifyOwner } from '@/lib/notify';
import { acceptQuotation, getQuotation, isLinkToken } from '@/lib/quotation';

export async function accept(form: FormData) {
  const token = form.get('token');
  if (!isLinkToken(token)) redirect('/');
  const name = String(form.get('name') ?? '').trim().replace(/\s+/g, ' ');
  let problem = '';
  if (name.length < 2 || name.length > 100) problem = 'nama';
  else if (form.get('agree') !== 'on') problem = 'setuju';
  else try {
    if ((await acceptQuotation(token, name)) === 'OK') after(async () => {
      const quotation = await getQuotation(token).catch(() => null);
      if (quotation) await notifyOwner(`Penawaran ${quotation.quotation_number} disetujui oleh ${name} (${quotation.client_name}).\nBuka: ${CONTROL_URL}/sales/quotations`);
    });
  } catch (error) {
    console.error('quotation_accept_failed', error instanceof Error ? error.message : 'unknown');
    problem = 'gagal';
  }
  redirect(`/penawaran/${token}${problem ? `?masalah=${problem}` : ''}`);
}
