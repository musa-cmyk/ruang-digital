import type { WebsiteServiceId } from '@ruang-digital/business';
import type { SignName } from '@/components/layout/Sign';

export interface Service {
  id: WebsiteServiceId;
  title: string;
  /** A photograph in public/foto. */
  photo: string;
  includes: Array<{ icon: SignName; text: string }>;
}

export const SERVICES: Service[] = [
  {
    id: 'website',
    title: 'Pembuatan website',
    photo: 'laptop',
    includes: [{ icon: 'page', text: 'Profil dan produk' }, { icon: 'phone', text: 'Pas di HP' }, { icon: 'chat', text: 'Tombol WhatsApp' }, { icon: 'globe', text: 'Domain dan hosting' }],
  },
  {
    id: 'kasir',
    title: 'Aplikasi kasir dan web toko',
    photo: 'baut',
    includes: [{ icon: 'receipt', text: 'Kasir dan struk' }, { icon: 'stock', text: 'Stok dan harga' }, { icon: 'bag', text: 'Katalog pembeli' }, { icon: 'chart', text: 'Laporan penjualan' }],
  },
  {
    id: 'sekolah',
    title: 'Aplikasi sekolah dan Apps Script',
    photo: 'sma',
    includes: [{ icon: 'attendance', text: 'Absensi' }, { icon: 'grades', text: 'Olah nilai' }, { icon: 'wallet', text: 'Kas dan tabungan' }, { icon: 'sheet', text: 'Google Sheets' }],
  },
  {
    id: 'template',
    title: 'Template dan produk digital',
    photo: 'toko-anyam',
    includes: [{ icon: 'layout', text: 'Template website' }, { icon: 'sheet', text: 'Spreadsheet' }, { icon: 'book', text: 'Buku dan jurnal' }, { icon: 'adjust', text: 'Bisa disesuaikan' }],
  },
];
