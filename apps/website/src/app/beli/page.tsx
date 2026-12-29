import type { Metadata } from 'next';
import Link from 'next/link';
import { BuyForm } from '@/components/buy/BuyForm';
import { Hint } from '@/components/layout/Hint';
import { Sign } from '@/components/layout/Sign';
import { Page } from '@/components/motion/Page';
import { getPrices } from '@/lib/prices';
import '@/components/buy/buy.css';

export const revalidate = 300;
export const metadata: Metadata = { title: 'Beli template', description: 'Pilih template website satuan atau paket, bayar lewat QRIS, e-wallet, atau rekening bank.', alternates: { canonical: '/beli' } };

export default async function BuyPage() {
  return (
    <Page name="beli">
      <section className="wrap-wide buy">
        <h1>Beli template</h1>
        <BuyForm prices={await getPrices()} />
        <div className="buy-custom">
          <Sign name="adjust" size={30} />
          <div className="hinted"><h2>Mau borongan yang isinya kamu tentukan?</h2><Hint>Tulis jumlahnya, untuk usaha apa saja, dan apa yang mau diubah. Kami kirim harganya dulu. Kalau kamu setuju, bayarnya lewat tautan yang sama caranya dengan di sini.</Hint></div>
          <Link href="/request?pintu=pesan&layanan=template" className="button water button-dark">Minta harga</Link>
        </div>
      </section>
    </Page>
  );
}
