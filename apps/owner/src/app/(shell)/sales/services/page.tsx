import { PageHeader, PageLayout } from '@/components/page';
import { ServicesClient } from '@/components/sales/ServicesClient';
import { listServicePackages, listServices } from '@/lib/sales/services-service';

export default async function ServicesPage() {
  const [services, packages] = await Promise.all([listServices({ includeArchived: true }), listServicePackages(undefined, { includeArchived: true })]);
  const failed = !services.success ? services.error : !packages.success ? packages.error : null;
  return (
    <PageLayout>
      <PageHeader title="Services" description="Layanan dan paketmu. Isi sekali, lalu pilih saat membuat penawaran. Daftar ini tidak tampil di situs." />
      {!services.success || !packages.success
        ? <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Layanan gagal dimuat: {failed?.message}</p>
        : <ServicesClient services={services.data} packages={packages.data} />}
    </PageLayout>
  );
}
