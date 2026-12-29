import type { Metadata } from 'next';
import { InvitationMaker } from '@/components/invitation/InvitationMaker';
import { getPrices } from '@/lib/prices';

export const metadata: Metadata = {
  title: 'Buat undangan digital',
  description: 'Isi sendiri undangan pernikahan, ulang tahun, aqiqah, khitanan, wisuda, syukuran, atau pengajian, lihat hasilnya langsung, lalu bagikan tautannya. Ada yang gratis.',
  alternates: { canonical: '/undangan/buat' },
};

export const revalidate = 300;
export default async function MakeInvitationPage() { return <InvitationMaker prices={await getPrices()} />; }
