import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { canDemo, findModel, MODELS, priceBook, rupiah, TEMPLATE_CODES } from '@ruang-digital/business';
import { ModelCard } from '@/components/model/ModelCard';
import { ModelFrame } from '@/components/model/ModelFrame';
import { Was } from '@/components/price/Was';
import { getPrices } from '@/lib/prices';
import { Page } from '@/components/motion/Page';

export const revalidate = 300;
export const generateStaticParams = () => MODELS.map((model) => ({ code: model.code.toLowerCase() }));
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const model = findModel((await params).code);
  return model ? { title: `${model.name} (${model.code})`, description: `Model contoh ${model.name.toLowerCase()}. ${model.for}.`, alternates: { canonical: `/model/${model.code.toLowerCase()}` } } : {};
}

export default async function ModelPage({ params }: { params: Promise<{ code: string }> }) {
  const model = findModel((await params).code);
  if (!model) notFound();
  const price = priceBook(await getPrices())(model.code);
  const others = [1, 2, 3].map((step) => MODELS[(MODELS.indexOf(model) + step) % MODELS.length]!);
  return (
    <Page name={`model-${model.code}`}>
      <section className="wrap-wide model-page">
        <header>
          <h1>{model.name} <span className="model-code">{model.code}</span></h1>
          <div className="actions"><Link href={`/request?model=${model.code}`} className="button water button-dark">Pesan seperti ini</Link>{canDemo(model.code) && <Link href={`/demo?model=${model.code}`} className="button water button-lime">Coba dengan nama usahaku</Link>}{TEMPLATE_CODES.includes(model.code) ? <Link href={`/beli?kode=${model.code}`} className="button water button-line">{`Beli templatenya, ${rupiah(price.price)}`}<Was price={price} /></Link> : <Link href="/model" className="button water button-line">Semua model</Link>}</div>
        </header>
        <ModelFrame code={model.code} />
        <ul className="model-has" aria-label="Yang ada di model ini">{model.includes.map((item) => <li key={item}>{item}</li>)}</ul>
        <div className="model-more"><h2>Model lainnya</h2><Link href="/model">Semua model</Link></div>
        <ul className="model-list">{others.map((other) => <li key={other.code}><ModelCard model={other} heading="h3" /></li>)}</ul>
      </section>
    </Page>
  );
}
