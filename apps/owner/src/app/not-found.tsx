import Link from 'next/link';

export default function RootNotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-start justify-center gap-3 p-6">
      <h1 className="text-xl font-semibold text-foreground">Halaman tidak ditemukan</h1>
      <p className="text-sm text-muted-foreground">Alamatnya mungkin salah atau datanya sudah tidak ada.</p>
      <Link href="/dashboard" className="text-sm font-semibold text-accent-text hover:underline">Kembali ke Dashboard</Link>
    </main>
  );
}
