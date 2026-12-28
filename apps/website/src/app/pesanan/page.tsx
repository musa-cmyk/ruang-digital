import type { Metadata } from 'next';
import Link from 'next/link';
import { Page } from '@/components/motion/Page';
import { SavedOrders } from '@/components/order/saved';
import { whatsappLink } from '@/lib/site';

export const metadata: Metadata = { title: 'Pantau pesanan', description: 'Lihat sampai mana pesanan website atau aplikasimu dikerjakan.', alternates: { canonical: '/pesanan' }, robots: { index: false } };

export default function OrdersPage() {
  return (
    <Page name="pesanan">
      <section className="wrap page-head orders-page">
        <h1>Pantau pesanan</h1>
        <p className="lead">Setiap pesanan punya tautan sendiri. Tautannya muncul setelah form terkirim, dan bisa kamu minta lagi lewat WhatsApp.</p>
        <SavedOrders><p className="orders-none">Belum ada pesanan yang pernah dibuka di perangkat ini.</p></SavedOrders>
        <div className="actions"><a className="button water button-dark" href={whatsappLink('Halo Ruang Digital, saya mau minta tautan untuk memantau pesanan saya.')}>Minta tautannya</a><Link className="button water button-line" href="/request">Kirim kebutuhan baru</Link></div>
      </section>
    </Page>
  );
}
