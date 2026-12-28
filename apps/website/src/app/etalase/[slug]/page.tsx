import type { Metadata } from 'next';
import { Page } from '@/components/motion/Page';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { lines } from '@ruang-digital/business';
import { ProductCover } from '@ruang-digital/ui/components/product-cover';
import { BuyLink } from '@/components/store/BuyLink';
import { Price } from '@/components/store/Price';
import { whatsappLink } from '@/lib/site';
import { getProducts } from '@/lib/store';

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };
export async function generateStaticParams() { return (await getProducts()).map(({ slug }) => ({ slug })); }
const find = async (params: Props['params']) => { const { slug } = await params; return (await getProducts()).find((product) => product.slug === slug); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await find(params);
  return product ? { title: product.name, description: product.tagline, alternates: { canonical: `/etalase/${product.slug}` } } : { title: 'Etalase' };
}

export default async function ProductPage({ params }: Props) {
  const product = await find(params);
  if (!product) notFound();
  const ask = whatsappLink(`Halo Ruang Digital, saya mau tanya soal ${product.name}.`);
  const text = [['Yang kamu butuhkan', product.needs], ['Yang belum bisa', product.limits]] as const;
  return (
    <Page name={`etalase-${product.slug}`}>
      <article className="wrap product">
        <p className="work-back"><Link href="/etalase">Semua produk</Link></p>
        <div className="product-row">
          <div className={`product-stage is-${product.cover_color}`}>
            {product.image ? <img src={product.image} alt={`Tampilan ${product.name}`} /> : <div className="product-cover"><ProductCover name={product.name} art={product.cover_art} color={product.cover_color} /></div>}
          </div>
          <div className="product-buy">
            <h1>{product.name}</h1>
            <p className="lead">{product.tagline}</p>
            <Price product={product} />
            <div className="product-actions">
              {product.buy_url ? <BuyLink href={product.buy_url} slug={product.slug} /> : <p className="product-soon"><strong>Segera dijual.</strong> Produknya sedang disiapkan di Lynk.id.</p>}
              {product.sample_url && <a href={product.sample_url} className="button button-line water" {...(product.sample_url.startsWith('/') ? { download: true } : { target: '_blank', rel: 'noopener noreferrer' })}>Coba contoh gratisnya</a>}
            </div>
            {product.buy_url && <><h2>Setelah menekan Beli</h2><ol><li>Halaman Lynk.id terbuka di tab baru.</li><li>Pilih cara bayar yang tersedia di sana.</li><li>Berkasnya dikirim lewat Lynk.id setelah pembayaran masuk.</li></ol></>}
            <p className="product-ask">Ragu cocok atau tidak? <a href={ask}>Tanya lewat WhatsApp</a></p>
          </div>
          <div className="product-facts">
            <section><h2>Yang kamu terima</h2><ul>{lines(product.receives).map((line) => <li key={line}>{line}</li>)}</ul></section>
            {text.map(([title, value]) => value && <section key={title}><h2>{title}</h2>{lines(value).map((line) => <p key={line}>{line}</p>)}</section>)}
          </div>
        </div>
      </article>
      <section className="free-band" aria-labelledby="tanya">
        <div className="wrap product-faq">
          <h2 id="tanya">Sebelum membeli</h2>
          <div>
            <section><h3>Kalau berkasnya bermasalah?</h3><p>Kabari lewat WhatsApp. Kesalahan dari berkasnya kami perbaiki dan kirim ulang.</p></section>
            <section><h3>Boleh dibagikan ke teman?</h3><p>Satu pembelian untuk satu orang. Contoh gratisnya boleh dibagikan.</p></section>
            <section><h3>Bisa disesuaikan?</h3><p>Bisa. Kirim kebutuhanmu, biaya penyesuaiannya dibicarakan terpisah.</p></section>
          </div>
        </div>
      </section>
    </Page>
  );
}
