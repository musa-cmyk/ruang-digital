import { PageHeader, PageLayout } from '@/components/page';
import { NewProjectForm } from '@/components/projects/NewProjectForm';
import { listClients } from '@/lib/crm/clients-service';
import { getQuotationById, getQuotationVersion } from '@/lib/sales/quotations-service';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ penawaran?: string }> }) {
  const { penawaran } = await searchParams;
  const [clients, version] = await Promise.all([listClients({ includeArchived: false }), penawaran && UUID.test(penawaran) ? getQuotationVersion(penawaran) : null]);
  const quote = version?.success ? await getQuotationById(version.data.quotation_id) : null;
  const client = clients.success && quote?.success ? clients.data.find((row) => row.id === quote.data.client_id) : undefined;
  const quotation = version?.success && quote?.success && client && quote.data.quotation_number && !quote.data.is_practice
    ? { versionId: version.data.id, number: quote.data.quotation_number, clientId: client.id, clientName: client.name, scope: version.data.scope } : undefined;
  return (
    <PageLayout className="max-w-3xl">
      <PageHeader title="Buat proyek" description="Tahap dan tugasnya masih bisa diubah kapan saja." />
      {!clients.success ? <p role="alert" className="text-sm text-danger">Daftar klien gagal dimuat: {clients.error.message}</p>
        : clients.data.length === 0 ? <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Belum ada klien aktif. Tambahkan klien dulu di menu Clients.</p>
        : <>{penawaran && !quotation && <p role="alert" className="rounded-md border border-warning/40 p-3 text-sm text-warning">Penawarannya tidak bisa dipakai. Pastikan sudah terbit, bukan uji coba, dan ditujukan ke klien yang masih aktif, atau isi proyeknya manual.</p>}<NewProjectForm clients={clients.data.map(({ id, name }) => ({ id, name }))} quotation={quotation} /></>}
    </PageLayout>
  );
}
