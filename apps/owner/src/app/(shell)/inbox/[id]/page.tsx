/**
 * @file apps/owner/src/app/(shell)/inbox/[id]/page.tsx
 * @description Server Component entry for Ruang Digital Inbound Request Detail
 */

import { notFound } from 'next/navigation';
import { PageLayout } from '@/components/page';
import { WEBSITE_URL } from '@/lib/finance/format';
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
        <div className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-danger text-sm">
          Gagal memuat permintaan masuk: {inboundRes.error.message}
        </div>
      </PageLayout>
    );
  }

  const inbound = inboundRes.data;
  const clients = clientsRes.success ? clientsRes.data : [];

  return (
    <PageLayout>
      <InboxDetailClient inbound={inbound} clients={clients} siteUrl={WEBSITE_URL} />
    </PageLayout>
  );
}
