import { PageHeader, PageLayout } from '@/components/page';
import { StoreClient } from '@/components/sales/StoreClient';
import { jakartaDate, WEBSITE_URL } from '@/lib/finance/format';
import { listStoreProducts } from '@/lib/store/service';

export default async function StorePage() {
  const products = await listStoreProducts();
  return (
    <PageLayout>
      <PageHeader title="Etalase" description="Produk yang dijual di situs. Pembeli membayar dan menerima berkasnya di Lynk.id." />
      {!products.success ? <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Etalase gagal dimuat: {products.error.message}</p>
        : <StoreClient products={products.data} today={jakartaDate()} siteUrl={WEBSITE_URL} />}
    </PageLayout>
  );
}
