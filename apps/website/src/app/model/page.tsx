import type { Metadata } from 'next';
import { MODELS } from '@ruang-digital/business';
import { ModelCard } from '@/components/model/ModelCard';
import { Page } from '@/components/motion/Page';

export const metadata: Metadata = { title: 'Model contoh', description: 'Contoh website dan aplikasi yang bisa dicoba dan dijadikan acuan sebelum memesan.', alternates: { canonical: '/model' } };

// Pages that run by themselves come first.
const ORDER = [...MODELS].sort((a, b) => Number(Boolean(b.page)) - Number(Boolean(a.page)));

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
