import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { canDemo, findModel, MODELS, modelTags, priceBook, rupiah, similarModels, TAGS, TEMPLATE_CODES } from '@ruang-digital/business';
import { TagIcon } from '@/components/layout/TagIcon';
import { ModelCard } from '@/components/model/ModelCard';
import { ModelFrame } from '@/components/model/ModelFrame';
import { Was } from '@/components/price/Was';
import { getPrices } from '@/lib/prices';
import { Page } from '@/components/motion/Page';

export const revalidate = 300;
export const generateStaticParams = () => MODELS.map((model) => ({ code: model.code.toLowerCase() }));
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const model = findModel((await params).code);
  return model ? { title: `${model.name} (${model.code})`, description: `Model contoh ${model.name.toLowerCase()}. ${model.for}.`, keywords: modelTags(model.code).words, alternates: { canonical: `/model/${model.code.toLowerCase()}` } } : {};
}

export default async function ModelPage({ params }: { params: Promise<{ code: string }> }) {
  const model = findModel((await params).code);
  if (!model) notFound();
  const price = priceBook(await getPrices())(model.code);
  const others = similarModels(model.code, 3).map((code) => findModel(code)!), { tags, words } = modelTags(model.code);
  return (
    <Page name={`model-${model.code}`}>
      <section className="wrap-wide model-page">
        <header>
          <h1>{model.name} <span className="model-code">{model.code}</span></h1>
          <div className="actions"><Link href={`/request?model=${model.code}`} className="button water button-dark">Pesan seperti ini</Link>{canDemo(model.code) && <Link href={`/demo?model=${model.code}`} className="button water button-lime">Coba dengan nama usahaku</Link>}{TEMPLATE_CODES.includes(model.code) ? <Link href={`/beli?kode=${model.code}`} className="button water button-line">{`Beli templatenya, ${rupiah(price.price)}`}<Was price={price} /></Link> : <Link href="/model" className="button water button-line">Semua model</Link>}</div>
        </header>
        <ModelFrame code={model.code} />
        <ul className="model-has" aria-label="Yang ada di model ini">{model.includes.map((item) => <li key={item}>{item}</li>)}</ul>
        <div className="model-use">
          <section aria-labelledby="cocok"><h2 id="cocok">Cocok untuk</h2><div className="tags is-big">{tags.map((id) => <Link key={id} href={`/boxqu?cari=${encodeURIComponent(TAGS[id].name)}`} prefetch={false}><TagIcon name={TAGS[id].icon} />{TAGS[id].name}</Link>)}</div></section>
          <section aria-labelledby="kata"><h2 id="kata">Kata kuncinya</h2><p className="model-words">{words.map((word) => <Link key={word} href={`/boxqu?cari=${encodeURIComponent(word)}`} prefetch={false}>{word}</Link>)}</p></section>
        </div>
        <div className="model-more"><h2>Model yang serupa</h2><Link href="/model">Semua model</Link></div>
        <ul className="model-list">{others.map((other) => <li key={other.code}><ModelCard model={other} heading="h3" /></li>)}</ul>
      </section>
    </Page>
  );
}
