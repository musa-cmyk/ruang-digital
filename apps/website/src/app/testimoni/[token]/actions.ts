'use server';

import { after } from 'next/server';
import { readTestimonial } from '@ruang-digital/business';
import type { SendState } from '@/components/home/VoiceForm';
import { CONTROL_URL, notifyOwner } from '@/lib/notify';
import { isLinkToken } from '@/lib/quotation';
import { submitTestimonial } from '@/lib/testimonials';

export async function send(_: SendState, form: FormData): Promise<SendState> {
  const token = form.get('token');
  const { value, problem } = readTestimonial({ name: form.get('name'), role: form.get('role'), quote: form.get('quote'), avatar: form.get('avatar') });
  if (!isLinkToken(token)) return { sent: false, problem: 'Tautannya tidak lengkap. Buka lagi dari pesan WhatsApp.' };
  if (problem) return { sent: false, problem };
  if (form.get('allowed') !== 'on') return { sent: false, problem: 'Centang izin menampilkannya dulu.' };
  try {
    const outcome = await submitTestimonial(token, value);
    if (outcome === 'UNKNOWN') return { sent: false, problem: 'Tautan ini sudah tidak berlaku. Minta yang baru lewat WhatsApp.' };
    if (outcome === 'SENT') return { sent: false, problem: 'Testimoni dari tautan ini sudah pernah dikirim.' };
    after(() => notifyOwner(`Testimoni baru dari ${value.name}.\nBuka: ${CONTROL_URL}/projects/testimonials`));
    return { sent: true, problem: null };
  } catch (error) {
    console.error('testimonial_failed', error instanceof Error ? error.message : 'unknown');
    return { sent: false, problem: 'Belum tersimpan. Tulisanmu masih ada di sini, coba kirim lagi.' };
  }
}
