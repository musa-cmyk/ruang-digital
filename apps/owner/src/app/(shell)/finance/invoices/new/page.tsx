import { PageHeader, PageLayout } from '@/components/page';
import { InvoiceForm } from '@/components/finance/InvoiceForm';
import { listClients } from '@/lib/crm/clients-service';

export default async function NewInvoicePage() {
  const clients = await listClients({ includeArchived: false });
  return (
    <PageLayout className="max-w-4xl">
      <PageHeader title="Buat invoice" description="Untuk tagihan tanpa penawaran. Kalau sudah ada penawaran, buat invoice dari halaman penawarannya." />
      {!clients.success ? <p role="alert" className="text-sm text-danger">Daftar klien gagal dimuat: {clients.error.message}</p>
        : clients.data.length === 0 ? <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Belum ada klien aktif. Tambahkan klien dulu di menu Clients.</p>
        : <InvoiceForm clients={clients.data} />}
    </PageLayout>
  );
}
