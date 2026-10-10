import Link from 'next/link';

export default function PublicNotFound() {
  return (
    <div>
      <h2>404 — Halaman Tidak Ditemukan</h2>
      <p>Halaman yang Anda tuju tidak ditemukan.</p>
      <Link href="/">Kembali ke Beranda</Link>
    </div>
  );
}
