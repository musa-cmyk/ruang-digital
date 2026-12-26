'use server';

import { after } from 'next/server';
import { readTestimonial, type TestimonialInput } from '@ruang-digital/business';
import { CONTROL_URL, notifyOwner } from '@/lib/notify';
import { isLinkToken } from '@/lib/quotation';
import { submitTestimonial } from '@/lib/testimonials';

export interface SendState { sent: boolean; problem: string | null; value: TestimonialInput | null }

export async function send(_: SendState, form: FormData): Promise<SendState> {
  const token = form.get('token');
  const { value, problem } = readTestimonial({ name: form.get('name'), role: form.get('role'), quote: form.get('quote'), avatar: form.get('avatar') });
  if (!isLinkToken(token)) return { sent: false, problem: 'Tautannya tidak lengkap. Buka lagi dari pesan WhatsApp.', value };
  if (problem) return { sent: false, problem, value };
  if (form.get('allowed') !== 'on') return { sent: false, problem: 'Centang izin menampilkannya dulu.', value };
  try {
    const outcome = await submitTestimonial(token, value);
    if (outcome === 'UNKNOWN') return { sent: false, problem: 'Tautan ini sudah tidak berlaku. Minta yang baru lewat WhatsApp.', value };
    if (outcome === 'SENT') return { sent: false, problem: 'Testimoni dari tautan ini sudah pernah dikirim.', value };
    after(() => notifyOwner(`Testimoni baru dari ${value.name}.\nBuka: ${CONTROL_URL}/projects/testimonials`));
    return { sent: true, problem: null, value };
  } catch (error) {
    console.error('testimonial_failed', error instanceof Error ? error.message : 'unknown');
    return { sent: false, problem: 'Belum tersimpan. Tulisanmu masih ada di sini, coba kirim lagi.', value };
  }
}
