import { PageHeader, PageLayout } from '@/components/page';
import { listQuotationSummaries } from '@/lib/sales/quotations-service';
import { listClients } from '@/lib/crm/clients-service';
import { listLeads } from '@/lib/crm/leads-service';
import { QuotationListClient } from '@/components/sales/QuotationListClient';

export default async function QuotationsPage() {
  const [quotes, clients, leads] = await Promise.all([
    listQuotationSummaries(),
    listClients({ includeArchived: true }),
    listLeads({ includeArchived: true }),
  ]);

  return (
    <PageLayout>
      <PageHeader
        title="Penawaran"
        description="Kelola draft, versi dokumen, dan penerbitan nomor resmi secara aman."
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
        />
      )}
    </PageLayout>
  );
}
