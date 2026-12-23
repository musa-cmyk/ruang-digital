import { PageHeader, PageLayout } from '@/components/page';
import { AttentionList } from '@/components/page/AttentionList';
import { loadAttention } from '@/lib/dashboard/load';

export default async function NotificationsPage() {
  const { items, missing } = await loadAttention();
  return (
    <PageLayout>
      <PageHeader title="Notifikasi" description="Yang menunggu tindakanmu. Barisnya hilang sendiri setelah pekerjaannya beres." />
      {missing.length > 0 && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Data {missing.join(', ')} gagal dimuat. Muat ulang halaman untuk mencoba lagi.</p>}
      {items.length > 0 ? <AttentionList items={items} /> : missing.length === 0 && <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Tidak ada yang menunggu.</p>}
    </PageLayout>
  );
}
