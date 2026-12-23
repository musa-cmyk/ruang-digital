import { PageHeader, PageLayout } from '@/components/page';
import { MenuManager } from '@/components/shell/MenuManager';

export default function MenuPage() {
  return (
    <PageLayout>
      <PageHeader title="Atur menu" description="Arsipkan menu yang jarang dipakai dan munculkan lagi kapan saja. Datanya tidak ikut terhapus. Pilihan ini berlaku di perangkat ini." />
      <MenuManager />
    </PageLayout>
  );
}
