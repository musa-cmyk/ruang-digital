/**
 * @file apps/owner/src/app/(shell)/inbox/page.tsx
 * @description Server Component entry for Ruang Digital Inbound Requests (Inbox)
 */

import { PageLayout, PageHeader } from '@/components/page';
import { listInboundRequests } from '@/lib/crm/inbox-service';
import { listClients } from '@/lib/crm/clients-service';
import { InboxPageClient } from '@/components/crm/InboxPageClient';

export default async function InboxPage() {
  const [inboundsRes, clientsRes] = await Promise.all([
    listInboundRequests(),
    listClients({ includeArchived: false }),
  ]);

  const inbounds = inboundsRes.success ? inboundsRes.data : [];
  const clients = clientsRes.success ? clientsRes.data : [];

  return (
    <PageLayout>
      <PageHeader
        eyebrow="CRM"
        title="Inbox"
        description="Permintaan masuk dan intake formulir Ruang Digital."
      />

      {inboundsRes.success ? (
        <InboxPageClient initialInbounds={inbounds} clients={clients} />
      ) : (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-rose-300 text-sm">
          Gagal memuat inbox: {inboundsRes.error.message}
        </div>
      )}
    </PageLayout>
  );
}
