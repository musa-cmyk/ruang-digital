import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findModel, MODELS } from '@ruang-digital/business';
import { ModelFrame } from '@/components/model/ModelFrame';
import { Page } from '@/components/motion/Page';

export const revalidate = 86400;
export const generateStaticParams = () => MODELS.map((model) => ({ code: model.code.toLowerCase() }));
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const model = findModel((await params).code);
  return model ? { title: `${model.name} (${model.code})`, description: `Model contoh ${model.name.toLowerCase()}. ${model.for}.`, alternates: { canonical: `/model/${model.code.toLowerCase()}` } } : {};
}

export default async function ModelPage({ params }: { params: Promise<{ code: string }> }) {
  const model = findModel((await params).code);
  if (!model) notFound();
  const next = MODELS[(MODELS.indexOf(model) + 1) % MODELS.length]!;
  return (
    <Page name={`model-${model.code}`}>
      <section className="wrap-wide model-page">
        <header>
          <div><p className="model-code">{model.code}</p><h1>{model.name}</h1></div>
          <div className="actions"><Link href={`/request?model=${model.code}`} className="button water button-dark">Pesan seperti ini</Link><Link href="/model" className="button water button-line">Semua model</Link></div>
        </header>
        <ModelFrame code={model.code} />
        <div className="model-facts">
          <section><h2>Yang ada di model ini</h2><ul>{model.includes.map((item) => <li key={item}>{item}</li>)}</ul></section>
          <section><h2>Yang bisa diubah</h2><ul>{model.changes.map((item) => <li key={item}>{item}</li>)}</ul></section>
          <section><h2>Cocok untuk</h2><p>{model.for}</p><p><Link href={`/model/${next.code.toLowerCase()}`}>{`Lihat berikutnya: ${next.name}`}</Link></p></section>
        </div>
      </section>
    </Page>
  );
}
