import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { priceBook, rupiah } from '@ruang-digital/business';
import { DemoRoom } from '@/components/demo/DemoRoom';
import { CopyLink, RememberOrder } from '@/components/order/saved';
import { countDemoVisit, getDemo } from '@/lib/demo';
import { getPrices } from '@/lib/prices';
import { isLinkToken } from '@/lib/quotation';
import { whatsappLink } from '@/lib/site';
import '@/components/demo/demo.css';

export const metadata: Metadata = { title: 'Demo website', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const date = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));

export default async function OwnDemoPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ kurang?: string; simpan?: string }> }) {
  const { token } = await params;
  const demo = isLinkToken(token) ? await getDemo(token) : null;
  if (!demo) notFound();
  if (demo.state === 'WAITING') {
    const missed = Number((await searchParams).kurang) || 0;
    return (
      <section className="wrap demo-state">
        <RememberOrder token={token} title={`Demo ${demo.business}`} at="demo" />
        <h1>Permintaanmu sudah kami terima</h1>
        <p>Kami baca ceritamu, lalu membuatkan demonya. Begitu jadi, demonya tampil di halaman ini, dan tautannya kami kirim ke email dan WhatsApp-mu.</p>
        <p>{missed > 0 ? 'Sebagian fotonya belum terunggah. Kirim lewat WhatsApp saja.' : demo.files.length > 0 ? `${demo.files.length} foto sudah kami terima.` : 'Punya foto atau logo? Kirim lewat WhatsApp.'}</p>
        <div className="actions"><a href={whatsappLink(`Halo Ruang Digital, ini foto untuk demo ${demo.business} (nomor ${demo.number}).`)} target="_blank" rel="noopener noreferrer" className="button water button-dark">Kirim foto lewat WhatsApp</a><CopyLink path={`/demo/${token}`} /></div>
      </section>
    );
  }
  if (demo.state === 'ENDED') {
    return (
      <section className="wrap demo-state">
        <h1>Masa demonya sudah selesai</h1>
        <p>Masih mau memakainya? Kabari kami, demonya bisa dibuka lagi.</p>
        <div className="actions"><a href={whatsappLink(`Halo Ruang Digital, saya mau demo ${demo.business} dibuka lagi.`)} target="_blank" rel="noopener noreferrer" className="button water button-dark">Minta dibuka lagi</a><Link href="/demo" className="button water button-line">Buat demo baru</Link></div>
      </section>
    );
  }
  after(() => countDemoVisit(token).catch(() => null));
  const price = priceBook(await getPrices().catch(() => []))('JASA-ONE');
  const keep = (await searchParams).simpan === '1';
  return <DemoRoom keep={keep} values={{ name: demo.business, town: demo.town, phone: demo.phone, title: demo.headline }} code={demo.model} hand={demo.has_page ? { token } : undefined} own={{ token, number: demo.number, until: date(demo.until), choice: demo.choice, price: rupiah(price.price) }} />;
}
