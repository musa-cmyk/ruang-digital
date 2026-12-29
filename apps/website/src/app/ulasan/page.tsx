import type { Metadata } from 'next';
import { Page } from '@/components/motion/Page';
import { VoiceForm } from '@/components/home/VoiceForm';
import { sendReview } from './actions';

export const metadata: Metadata = { title: 'Beri ulasan', description: 'Ceritakan pengalamanmu memakai website atau aplikasi buatan Ruang Digital.', alternates: { canonical: '/ulasan' } };

export default function ReviewPage() {
  return (
    <Page name="ulasan">
      <section className="wrap page-head voice-page">
        <h1>Beri ulasan</h1>
        <p className="lead">Dibaca dulu sebelum tampil di situs.</p>
        <VoiceForm send={sendReview} visitor />
      </section>
    </Page>
  );
}
