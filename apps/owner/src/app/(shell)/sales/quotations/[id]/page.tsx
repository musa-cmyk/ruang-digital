import { notFound } from 'next/navigation';
import { PageLayout } from '@/components/page';
import {
  getQuotationById,
  getQuotationVersions,
  listQuotationItems,
} from '@/lib/sales/quotations-service';
import { getClientById } from '@/lib/crm/clients-service';
import { getLeadById } from '@/lib/crm/leads-service';
import { getBusinessSettingsSnapshot } from '@/lib/settings/service';
import { QuotationDetailClient } from '@/components/sales/QuotationDetailClient';

export default async function QuotationDetailPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ version?: string }>;
}) {
  const { id } = await props.params;
  const { version: selectedId } = await props.searchParams;
  const [quotation, versions, settings] = await Promise.all([
    getQuotationById(id),
    getQuotationVersions(id),
    getBusinessSettingsSnapshot(),
  ]);

  if (!quotation.success) {
    if (quotation.error.code === 'NOT_FOUND') notFound();
    return (
      <PageLayout>
        <div role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm">
          {quotation.error.message}
        </div>
      </PageLayout>
    );
  }
  if (!versions.success) {
    return <PageLayout><div role="alert" className="rounded-lg border border-danger/30 p-4 text-sm">
      Tidak dapat memuat versi: {versions.error.message}
    </div></PageLayout>;
  }

  const selected = versions.data.find((v) => v.id === selectedId) ?? versions.data[0];
  if (!selected) {
    return <PageLayout><div role="alert">Penawaran tidak memiliki versi. Hubungi administrator.</div></PageLayout>;
  }
  const [items, referenceName] = await Promise.all([
    listQuotationItems(selected.id),
    (async () => {
      if (quotation.data.client_id) {
        const client = await getClientById(quotation.data.client_id);
        return client.success ? client.data.name : 'Klien tidak tersedia';
      }
      if (quotation.data.lead_id) {
        const lead = await getLeadById(quotation.data.lead_id);
        return lead.success ? lead.data.contact_name : 'Prospek tidak tersedia';
      }
      return 'Penerima belum ditentukan';
    })(),
  ]);
  if (!items.success) {
    return <PageLayout><div role="alert" className="rounded-lg border border-danger/30 p-4 text-sm">
      Tidak dapat memuat item penawaran: {items.error.message}
    </div></PageLayout>;
  }

  return <PageLayout><QuotationDetailClient
    quotation={quotation.data}
    selected={selected}
    versions={versions.data}
    items={items.data}
    referenceName={referenceName}
    business={settings.success ? settings.data.businessProfile : null}
  /></PageLayout>;
}
