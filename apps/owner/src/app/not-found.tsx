import Link from 'next/link';

export default function RootNotFound() {
  return (
    <div>
      <h2>404 — Halaman Tidak Ditemukan</h2>
      <p>Halaman yang Anda tuju tidak ditemukan pada sistem Ruang Digital.</p>
      <Link href="/dashboard">Kembali ke Dashboard</Link>
    </div>
  );
}
