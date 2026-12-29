import type { Metadata } from 'next';
import { BoxRoom } from '@/components/box/BoxRoom';
import { Closing } from '@/components/layout/Closing';
import { Page } from '@/components/motion/Page';
import { searchBox } from '@/lib/boxqu';

export const revalidate = 300;
export const metadata: Metadata = { title: 'BoxQu, gudang semua karya', description: 'Template website, undangan digital, jurnal, dan aplikasi gratis buatan Ruang Digital, semuanya di satu gudang.', alternates: { canonical: '/boxqu' } };

export default async function BoxPage() {
  return <Page name="boxqu"><BoxRoom first={await searchBox(null, '', 0)} /><Closing title="Belum ada yang pas? Kami buatkan." /></Page>;
}
