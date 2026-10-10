import { PageLayout, PageHeader } from '@/components/page';

export default function FinanceOverviewPage() {
  return (
    <PageLayout>
      <PageHeader
        eyebrow="FINANCE"
        title="Finance"
        description="Kelola arus keuangan dan performa bisnis."
      />
      <div className="text-sm text-muted-foreground">
        <p>Module foundation only.</p>
      </div>
    </PageLayout>
  );
}
