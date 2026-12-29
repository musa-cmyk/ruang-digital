import { PageHeader, PageLayout } from '@/components/page';
import { PricesClient } from '@/components/sales/PricesClient';
import { jakartaDate, WEBSITE_URL } from '@/lib/finance/format';
import { listPrices } from '@/lib/prices/service';
import { listStoreProducts } from '@/lib/store/service';

export default async function PricesPage() {
  const [prices, products] = await Promise.all([listPrices(), listStoreProducts()]);
  return (
    <PageLayout>
      <PageHeader title="Harga" description="Harga dan promo semua yang dijual di situs." />
      {prices.success ? <PricesClient rows={prices.data} products={products.success ? products.data : []} today={jakartaDate()} siteUrl={WEBSITE_URL} />
        : <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{prices.error.message}</p>}
    </PageLayout>
  );
}
