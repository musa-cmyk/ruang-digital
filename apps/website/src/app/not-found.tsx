import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="wrap page-head">
      <h1>Halaman ini tidak ada</h1>
      <p className="lead">Alamatnya mungkin salah ketik atau halamannya sudah dipindah.</p>
      <Link href="/" className="button water button-dark">Ke beranda</Link>
    </section>
  );
}
