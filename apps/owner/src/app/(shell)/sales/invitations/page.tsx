import { PageHeader, PageLayout } from '@/components/page';
import { InvitationsClient } from '@/components/sales/InvitationsClient';
import { WEBSITE_URL } from '@/lib/finance/format';
import { listInvitations } from '@/lib/invitations/service';

export default async function InvitationsPage() {
  const items = await listInvitations();
  return (
    <PageLayout>
      <PageHeader title="Undangan" description="Undangan digital yang dibuat pengunjung sendiri di situs." />
      {items.success ? <InvitationsClient items={items.data} siteUrl={WEBSITE_URL} /> : <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{items.error.message}</p>}
    </PageLayout>
  );
}
