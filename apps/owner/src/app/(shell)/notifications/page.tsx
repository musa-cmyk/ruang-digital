import { PageHeader, PageLayout } from '@/components/page';
import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';
import { NAVIGATION_DOMAINS } from '@/components/shell/navigation';
import { loadGaps } from '@/lib/dashboard/load-menu';
import { AttentionList } from '@/components/page/AttentionList';
import { loadAttention } from '@/lib/dashboard/load';

export default async function NotificationsPage() {
  const [{ items, missing }, gaps] = await Promise.all([loadAttention(), loadGaps()]);
  const unfinished = NAVIGATION_DOMAINS.flatMap((group) => group.items).filter((item) => gaps[item.href]);
  return (
    <PageLayout>
      <PageHeader title="Notifikasi" description="Yang menunggu tindakanmu. Barisnya hilang sendiri setelah pekerjaannya beres." />
      {missing.length > 0 && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Data {missing.join(', ')} gagal dimuat. Muat ulang halaman untuk mencoba lagi.</p>}
      {items.length > 0 ? <AttentionList items={items} /> : missing.length === 0 && <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Tidak ada yang menunggu.</p>}
      {unfinished.length > 0 && <section className="space-y-3"><h2 className="font-semibold text-foreground">Belum lengkap</h2><ul className="divide-y divide-border rounded-lg border border-border bg-surface">{unfinished.map((item) => <li key={item.href}><Link href={item.href} className="flex items-center gap-3 px-4 py-3.5 text-sm hover:bg-surface-elevated sm:px-5"><TriangleAlert className="size-5 shrink-0 fill-[#FFD9B0] text-[#E86A00]" aria-hidden="true" /><span><span className="block font-semibold text-foreground">{item.title}</span><span className="block text-muted-foreground">{gaps[item.href]}</span></span></Link></li>)}</ul></section>}
    </PageLayout>
  );
}
