/**
 * @file apps/owner/src/app/(shell)/crm/clients/[id]/page.tsx
 * @description Server Component entry for Ruang Digital Client 360 Detail
 */

import { notFound } from 'next/navigation';
import { PageLayout } from '@/components/page';
import {
  getClientById,
  listClientContacts,
  listClientCommunications,
} from '@/lib/crm/clients-service';
import { Client360Client } from '@/components/crm/Client360Client';
import { ClientWork } from '@/components/crm/ClientWork';
import { listInvoices } from '@/lib/finance/service';
import { listProjects } from '@/lib/projects/service';
import { listQuotationSummaries } from '@/lib/sales/quotations-service';

export default async function ClientDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;

  const [clientRes, contactsRes, commsRes, quotations, invoices, projects] = await Promise.all([
    getClientById(id),
    listClientContacts(id),
    listClientCommunications(id),
    listQuotationSummaries(),
    listInvoices(),
    listProjects(),
  ]);

  if (!clientRes.success) {
    if (clientRes.error.code === 'NOT_FOUND') {
      notFound();
    }

    return (
      <PageLayout>
        <div className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-danger text-sm">
          Gagal memuat client: {clientRes.error.message}
        </div>
      </PageLayout>
    );
  }

  const client = clientRes.data;
  const contacts = contactsRes.success ? contactsRes.data : [];
  const communications = commsRes.success ? commsRes.data : [];

  return (
    <PageLayout>
      <Client360Client
        client={client}
        contacts={contacts}
        communications={communications}
        work={<ClientWork clientId={id} active={client.status === 'ACTIVE'}
          quotations={quotations.success ? quotations.data.filter((row) => row.quotation.client_id === id) : null}
          invoices={invoices.success ? invoices.data.filter((row) => row.client_id === id) : null}
          projects={projects.success ? projects.data.filter((row) => row.client_id === id) : null} />}
      />
    </PageLayout>
  );
}
