/**
 * @file apps/owner/src/app/(shell)/crm/leads/[id]/page.tsx
 * @description Server Component entry for Ruang Digital Lead Detail
 */

import { notFound } from 'next/navigation';
import { PageLayout } from '@/components/page';
import { getLeadById } from '@/lib/crm/leads-service';
import { listClients } from '@/lib/crm/clients-service';
import { LeadDetailClient } from '@/components/crm/LeadDetailClient';

export default async function LeadDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;

  const [leadRes, clientsRes] = await Promise.all([
    getLeadById(id),
    listClients({ includeArchived: false }),
  ]);

  if (!leadRes.success) {
    if (leadRes.error.code === 'NOT_FOUND') {
      notFound();
    }

    return (
      <PageLayout>
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-rose-300 text-sm">
          Gagal memuat lead: {leadRes.error.message}
        </div>
      </PageLayout>
    );
  }

  const lead = leadRes.data;
  const clients = clientsRes.success ? clientsRes.data : [];

  return (
    <PageLayout>
      <LeadDetailClient lead={lead} clients={clients} />
    </PageLayout>
  );
}
