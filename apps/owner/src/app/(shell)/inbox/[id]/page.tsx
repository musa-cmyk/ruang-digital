/**
 * @file apps/owner/src/app/(shell)/inbox/[id]/page.tsx
 * @description Server Component entry for Ruang Digital Inbound Request Detail
 */

import { notFound } from 'next/navigation';
import { PageLayout } from '@/components/page';
import { getInboundRequestById } from '@/lib/crm/inbox-service';
import { listClients } from '@/lib/crm/clients-service';
import { InboxDetailClient } from '@/components/crm/InboxDetailClient';

export default async function InboxDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;

  const [inboundRes, clientsRes] = await Promise.all([
    getInboundRequestById(id),
    listClients({ includeArchived: false }),
  ]);

  if (!inboundRes.success) {
    if (inboundRes.error.code === 'NOT_FOUND') {
      notFound();
    }

    return (
      <PageLayout>
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-rose-300 text-sm">
          Gagal memuat permintaan masuk: {inboundRes.error.message}
        </div>
      </PageLayout>
    );
  }

  const inbound = inboundRes.data;
  const clients = clientsRes.success ? clientsRes.data : [];

  return (
    <PageLayout>
      <InboxDetailClient inbound={inbound} clients={clients} />
    </PageLayout>
  );
}
