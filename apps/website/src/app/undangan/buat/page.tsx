import type { Metadata } from 'next';
import { InvitationMaker } from '@/components/invitation/InvitationMaker';

export const metadata: Metadata = {
  title: 'Buat undangan digital',
  description: 'Isi sendiri undangan pernikahan, ulang tahun, aqiqah, khitanan, wisuda, syukuran, atau pengajian, lihat hasilnya langsung, lalu bagikan tautannya. Ada yang gratis, dan Basic Rp20.000.',
  alternates: { canonical: '/undangan/buat' },
};

export default function MakeInvitationPage() { return <InvitationMaker />; }
