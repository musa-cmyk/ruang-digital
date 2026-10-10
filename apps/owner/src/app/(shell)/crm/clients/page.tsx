/**
 * @file apps/owner/src/app/(shell)/crm/clients/page.tsx
 * @description Server Component entry for Ruang Digital CRM Clients List
 */

import { PageLayout, PageHeader } from '@/components/page';
import { listClients } from '@/lib/crm/clients-service';
import { ClientsPageClient } from '@/components/crm/ClientsPageClient';

export default async function ClientsPage() {
  const result = await listClients({ includeArchived: true });
  const clients = result.success ? result.data : [];

  return (
    <PageLayout>
      <PageHeader
        eyebrow="CRM"
        title="Clients"
        description="database klien dan organisasi Ruang Digital."
      />

      {result.success ? (
        <ClientsPageClient initialClients={clients} />
      ) : (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-rose-300 text-sm">
          Gagal memuat data client: {result.error.message}
        </div>
      )}
    </PageLayout>
  );
}
