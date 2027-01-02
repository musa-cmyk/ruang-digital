import type { Metadata } from 'next';
import { SITE, whatsappLink } from '@/lib/site';

export const metadata: Metadata = { title: 'Privasi', description: 'Data yang diterima Ruang Digital dari situs ini dan untuk apa dipakai.', alternates: { canonical: '/privasi' } };

// Said only while it is true: on Vercel the two keys lib/notify.ts uses must be set, on Cloudflare the bot is always connected.
const HOST = process.env.SITE_HOST ?? 'Vercel';
const TELEGRAM = HOST === 'Cloudflare' || (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID)
  ? ' Saat ada pesan baru, pengelola mendapat pemberitahuan lewat Telegram dan di perangkatnya, berisi nama, usaha, dan jenis kebutuhanmu, tanpa nomor dan ceritamu.' : '';

const PARTS = [
  { title: 'Data yang kami terima', text: 'Hanya yang kamu tulis sendiri di form kebutuhan: nama, nomor WhatsApp, email kalau kamu memesan, usaha atau lembaga, perkiraan anggaran, dan ceritamu. Di formulir lengkap: jawabanmu dan berkas yang kamu unggah. Kalau kamu menyetujui penawaran, nama dan waktu persetujuannya juga tercatat. Ulasan berisi nama, usaha, dan kalimatmu, dan baru tampil di situs setelah kamu izinkan dan kami baca.' },
  { title: 'Dipakai untuk apa', text: 'Untuk membalas pesanmu, membuat penawaran, mengerjakan proyek, dan menagihnya. Datamu tidak kami jual dan tidak kami pakai untuk iklan.' },
  { title: 'Di mana disimpannya', text: `Di aplikasi kontrol Ruang Digital yang hanya bisa dibuka pengelolanya, ${SITE.owner}. Situs dan datanya berjalan di layanan ${HOST} dan Supabase.${TELEGRAM}` },
  { title: 'Hitungan pengunjung', text: 'Kami menghitung berapa orang yang membuka tiap halaman per hari, supaya tahu karya mana yang diminati. Tanpa cookie, dan tanpa mencatat siapa kamu. Kode acak untuk membedakan pengunjung dihapus pada kunjungan pertama di hari berikutnya.' },
  { title: 'Tautan pesanan', text: 'Setelah mengirim form, kamu mendapat tautan rahasia untuk memantau pesanan. Halamannya menampilkan status, tahap pekerjaan, penawaran, dan tagihanmu, tanpa nomor WhatsApp dan ceritamu. Isi formulir lengkap bisa dibuka dari tautan yang sama, jadi jangan membagikannya. Browsermu mengingat tautan dan jawaban yang belum terkirim di perangkat ini saja.' },
  { title: 'Email', text: 'Tanda pesanan diterima, tanda terima project, invoice, dan tautan unduhan kami kirim dari Gmail Ruang Digital, jadi alamat dan isi emailnya lewat Google. Kami tidak mengirim iklan.' },
  { title: 'Undangan digital', text: 'Yang kamu masukkan ke undangan (nama, orang tua, tanggal, alamat acara, foto, dan nomor WhatsApp kalau diisi) bisa dilihat siapa saja yang punya tautannya, dan halamannya kami minta tidak dimasukkan ke mesin pencari. Nama tamu ada di ujung tautan dan tidak dikirim ke kami. Foto dikecilkan di perangkatmu sebelum dikirim, dan data tersembunyinya, seperti lokasi pengambilan, tidak ikut. Undangan dan fotonya dihapus dari data kami setelah masa tayangnya lewat 30 hari.' },
  { title: 'Demo gratis', text: 'Untuk demo kami meminta nama usaha, kota, nomor WhatsApp, dan email. Nomormu dipakai di tombol WhatsApp demo itu sendiri, jadi terlihat oleh orang yang kamu beri tautannya. Demo baru dipajang dengan nama usahamu kalau kamu mengizinkan, selalu tanpa nomor dan email. Demo yang tidak dilanjutkan dihapus dari data kami setelah masa aktifnya lewat 30 hari.' },
  { title: 'Pembelian template', text: 'Untuk membeli, kami meminta nama dan email, dan nomor WhatsApp kalau kamu mau mengisinya. Uangnya kamu kirim langsung ke QRIS, e-wallet, atau rekening kami, jadi situs ini tidak pernah melihat data kartu atau rekeningmu. Pesanan yang tidak jadi dibayar dihapus setelah 30 hari. Yang sudah lunas disimpan sebagai catatan penjualan.' },
  { title: 'Bintang, suka, dan masukan', text: 'Kalau kamu memberi bintang atau suka, browsermu menyimpan kode acak supaya satu browser dihitung sekali dan nilainya bisa kamu ubah. Masukan untuk karya gratis hanya dibaca pengelola, dan namanya boleh dikosongkan.' },
  { title: 'Pencegah spam', text: 'Alamat internet pengirim form, demo, pesanan, undangan, ulasan, nilai, dan masukan diubah menjadi kode acak untuk membatasi kiriman berulang. Form juga memakai Cloudflare Turnstile, yang membaca tanda-tanda teknis browsermu untuk membedakan orang dari robot. Situs ini tidak memasang iklan atau pelacak dari pihak lain.' },
];

export default function PrivacyPage() {
  return (
    <section className="wrap page-head">
      <h1>Privasi</h1>
      <p className="lead">Singkatnya: kami hanya memakai datamu untuk mengerjakan kebutuhanmu.</p>
      <div className="plain">
        {PARTS.map((part) => <div key={part.title}><h2>{part.title}</h2><p>{part.text}</p></div>)}
        <div><h2>Mau datamu dilihat atau dihapus?</h2><p>Kabari kami <a href={whatsappLink('Halo Ruang Digital, saya mau bertanya soal data saya.')}>lewat WhatsApp</a>. Catatan pembayaran bisa jadi tetap perlu kami simpan.</p></div>
      </div>
    </section>
  );
}
