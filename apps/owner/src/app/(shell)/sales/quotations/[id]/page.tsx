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
import { listServicePackages, listServices } from '@/lib/sales/services-service';
import { priceLabel } from '@/lib/sales/price';
import { QuotationDetailClient, type CatalogChoice } from '@/components/sales/QuotationDetailClient';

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
  const [items, catalog, reference] = await Promise.all([
    listQuotationItems(selected.id),
    selected.status === 'DRAFT' ? loadCatalog() : [],
    (async () => {
      if (quotation.data.client_id) {
        const client = await getClientById(quotation.data.client_id);
        return client.success ? { name: client.data.name, phone: client.data.phone } : { name: 'Klien tidak tersedia', phone: null };
      }
      if (quotation.data.lead_id) {
        const lead = await getLeadById(quotation.data.lead_id);
        return lead.success ? { name: lead.data.contact_name, phone: lead.data.contact_phone } : { name: 'Prospek tidak tersedia', phone: null };
      }
      return { name: 'Penerima belum ditentukan', phone: null };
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
    referenceName={reference.name}
    referencePhone={reference.phone}
    business={settings.success ? settings.data.businessProfile : null}
    catalog={catalog}
  /></PageLayout>;
}

/** Optional help for the item form; the quotation still works when it cannot be loaded. */
async function loadCatalog(): Promise<CatalogChoice[]> {
  const [services, packages] = await Promise.all([listServices(), listServicePackages()]);
  if (!services.success || !packages.success) return [];
  return services.data.flatMap((service) => [
    { id: service.id, group: service.name, label: `${service.name} (${priceLabel(service.pricing_type, service.starting_price)})`, description: service.name, price: Number(service.starting_price ?? 0) },
    ...packages.data.filter((item) => item.service_id === service.id).map((item) => ({
      id: item.id, group: service.name, label: `${item.name} (${priceLabel(item.pricing_type, item.price)})`, description: `${service.name}, ${item.name}`, price: Number(item.price ?? 0),
    })),
  ]);
}
