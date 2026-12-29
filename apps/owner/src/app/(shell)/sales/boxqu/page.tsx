import { rowsToday } from '@ruang-digital/business';
import { PageHeader, PageLayout } from '@/components/page';
import { BoxClient } from '@/components/sales/BoxClient';
import { getBox } from '@/lib/boxqu/service';
import { jakartaDate, WEBSITE_URL } from '@/lib/finance/format';
import { listPrices } from '@/lib/prices/service';

export default async function BoxPage() {
  const [box, prices] = await Promise.all([getBox(), listPrices()]);
  return (
    <PageLayout>
      <PageHeader title="BoxQu" description="Gudang karya di situs, dan kunci untuk yang sudah membeli." />
      {box.success ? <BoxClient items={box.data.items} keys={box.data.keys} prices={prices.success ? rowsToday(prices.data, jakartaDate()) : []} siteUrl={WEBSITE_URL} pictureUrl={`${process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '')}/storage/v1/object/public/portfolio/`} /> : <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{box.error.message}</p>}
    </PageLayout>
  );
}
