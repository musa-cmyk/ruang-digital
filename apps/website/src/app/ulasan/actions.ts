'use server';

import { headers } from 'next/headers';
import { after } from 'next/server';
import { readTestimonial } from '@ruang-digital/business';
import type { SendState } from '@/components/home/VoiceForm';
import { CONTROL_URL, notifyOwner } from '@/lib/notify';
import { ENTRY_WORDS, enterForm } from '@/lib/robot';
import { submitReview } from '@/lib/testimonials';
import { anonymous } from '@/lib/visitor';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function sendReview(_: SendState, form: FormData): Promise<SendState> {
  const { value, problem } = readTestimonial({ name: form.get('name'), role: form.get('role'), quote: form.get('quote'), avatar: form.get('avatar') });
  // Honeypot: people never see this field, so a filled one is discarded silently.
  if (form.get('situs')) return { sent: true, problem: null };
  if (problem) return { sent: false, problem };
  if (form.get('allowed') !== 'on') return { sent: false, problem: 'Centang izin menampilkannya dulu.' };
  const about = String(form.get('about') ?? '').replace(/\s+/g, ' ').trim();
  if (!about || about.length > 100) return { sent: false, problem: 'Tulis apa yang kamu pakai dari Ruang Digital, paling banyak 100 huruf.' };
  const id = String(form.get('id') ?? '');
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!UUID.test(id) || !key) return { sent: false, problem: 'Ulasan belum bisa dikirim. Muat ulang halaman, lalu coba lagi.' };
  const { ip } = anonymous({ headers: await headers() }, key);
  try {
    const entry = await enterForm('REVIEW', id, ip, form.get('robot'));
    if (entry !== 'OK') return { sent: false, problem: ENTRY_WORDS[entry], ...(entry === 'AGAIN' ? { robot: true } : {}) };
    if ((await submitReview(id, value, about, ip)) === 'RATE_LIMITED') return { sent: false, problem: 'Hari ini sudah banyak ulasan dari jaringanmu. Coba lagi besok.' };
    after(() => notifyOwner(`Ulasan baru dari pengunjung: ${value.name}.\nBuka: ${CONTROL_URL}/projects/testimonials`));
    return { sent: true, problem: null };
  } catch (error) {
    console.error('review_failed', error instanceof Error ? error.message : 'unknown');
    return { sent: false, problem: 'Belum tersimpan. Tulisanmu masih ada di sini, coba kirim lagi.' };
  }
}
