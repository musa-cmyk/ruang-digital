/**
 * @file apps/owner/src/app/(shell)/crm/leads/page.tsx
 * @description Server Component entry for Ruang Digital CRM Leads Pipeline & List
 */

import { PageLayout, PageHeader } from '@/components/page';
import { listLeads } from '@/lib/crm/leads-service';
import { listClients } from '@/lib/crm/clients-service';
import { LeadsPipelineClient } from '@/components/crm/LeadsPipelineClient';

export default async function LeadsPage() {
  const [leadsRes, clientsRes] = await Promise.all([
    listLeads({ includeArchived: true }),
    listClients({ includeArchived: false }),
  ]);

  const leads = leadsRes.success ? leadsRes.data : [];
  const clients = clientsRes.success ? clientsRes.data : [];

  return (
    <PageLayout>
      <PageHeader
        title="Leads"
        description="Pipeline prospek dan peluang bisnis Ruang Digital."
      />

      {leadsRes.success ? (
        <LeadsPipelineClient initialLeads={leads} clients={clients} />
      ) : (
        <div className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-danger text-sm">
          Gagal memuat data pipeline lead: {leadsRes.error.message}
        </div>
      )}
    </PageLayout>
  );
}
