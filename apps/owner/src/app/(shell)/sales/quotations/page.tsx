import { PageHeader, PageLayout } from '@/components/page';
import { listQuotationSummaries } from '@/lib/sales/quotations-service';
import { listClients } from '@/lib/crm/clients-service';
import { listLeads } from '@/lib/crm/leads-service';
import { QuotationListClient } from '@/components/sales/QuotationListClient';

export default async function QuotationsPage({ searchParams }: { searchParams: Promise<{ klien?: string; calon?: string }> }) {
  const { klien, calon } = await searchParams;
  const [quotes, clients, leads] = await Promise.all([
    listQuotationSummaries(),
    listClients({ includeArchived: true }),
    listLeads({ includeArchived: true }),
  ]);

  return (
    <PageLayout>
      <PageHeader
        title="Penawaran"
        description="Harga dan lingkup kerja untuk klien, dari draft sampai terbit."
      />
      {!quotes.success ? (
        <div role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-foreground">
          Tidak dapat memuat penawaran: {quotes.error.message}
        </div>
      ) : (
        <QuotationListClient
          rows={quotes.data}
          clients={clients.success ? clients.data : []}
          leads={leads.success ? leads.data : []}
          clientsLoaded={clients.success}
          leadsLoaded={leads.success}
          initialClientId={clients.success ? clients.data.find((client) => client.id === klien && client.status === 'ACTIVE')?.id : undefined}
          initialLeadId={leads.success ? leads.data.find((lead) => lead.id === calon && !lead.archived_at)?.id : undefined}
        />
      )}
    </PageLayout>
  );
}
