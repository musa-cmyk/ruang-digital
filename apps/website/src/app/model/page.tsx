import type { Metadata } from 'next';
import { MODELS } from '@ruang-digital/business';
import { ModelCard } from '@/components/model/ModelCard';
import { Page } from '@/components/motion/Page';

export const metadata: Metadata = { title: 'Model contoh', description: 'Contoh website dan aplikasi yang bisa dicoba dan dijadikan acuan sebelum memesan.', alternates: { canonical: '/model' } };

// The complete ones come first.
const FIRST = ['T-2', 'W-4', 'K-1', 'S-1', 'E-1', 'W-1', 'T-1', 'W-3', 'W-2'];
const place = (code: string) => (FIRST.includes(code) ? FIRST.indexOf(code) : FIRST.length);
const ORDER = [...MODELS].sort((a, b) => place(a.code) - place(b.code));

export default function ModelsPage() {
  return (
    <Page name="model">
      <section className="wrap page-head is-split">
        <h1>Model contoh</h1>
        <p className="lead">Coba dulu, lalu sebutkan kodenya waktu memesan. Nama dan datanya karangan, dan semuanya bisa disesuaikan.</p>
      </section>
      <ul className="wrap model-list">
        {ORDER.map((model) => <li key={model.code}><ModelCard model={model} /></li>)}
      </ul>
    </Page>
  );
}
