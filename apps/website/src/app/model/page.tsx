import type { Metadata } from 'next';
import Link from 'next/link';
import { MODELS } from '@ruang-digital/business';
import { Page } from '@/components/motion/Page';

export const metadata: Metadata = { title: 'Model contoh', description: 'Contoh website dan aplikasi yang bisa dicoba dan dijadikan acuan sebelum memesan.', alternates: { canonical: '/model' } };

export default function ModelsPage() {
  return (
    <Page name="model">
      <section className="wrap page-head is-split">
        <h1>Model contoh</h1>
        <p className="lead">Coba dulu, lalu sebutkan kodenya waktu memesan. Nama dan datanya karangan, dan semuanya bisa disesuaikan.</p>
      </section>
      <ul className="wrap model-list">
        {MODELS.map((model) => (
          <li key={model.code}>
            <Link href={`/model/${model.code.toLowerCase()}`}>
              <img src={`/contoh/model-${model.code.toLowerCase()}.webp`} alt="" width={640} height={400} loading="lazy" decoding="async" />
              <span className="model-code">{model.code}</span><h2>{model.name}</h2><p>{model.for}</p>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
