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

export default async function ClientDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;

  const [clientRes, contactsRes, commsRes] = await Promise.all([
    getClientById(id),
    listClientContacts(id),
    listClientCommunications(id),
  ]);

  if (!clientRes.success) {
    if (clientRes.error.code === 'NOT_FOUND') {
      notFound();
    }

    return (
      <PageLayout>
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-rose-300 text-sm">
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
      />
    </PageLayout>
  );
}
