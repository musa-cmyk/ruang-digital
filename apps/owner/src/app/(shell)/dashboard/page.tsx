import { PageLayout, PageHeader } from '@/components/page';
import {
  DashboardSection,
  MetricCard,
  OperationalPanel,
  ActivityPanel,
  DashboardDataState,
} from '@/components/dashboard';

export default function DashboardPage() {
  return (
    <PageLayout>
      <PageHeader
        eyebrow="OVERVIEW"
        title="Dashboard"
        description="Ringkasan operasional Ruang Digital."
      />

      {/* Summary Zone */}
      <DashboardSection
        title="Ringkasan"
        description="Metrik utama operasional dan performa bisnis."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Revenue"
            description="Pendapatan terealisasi."
          />
          <MetricCard
            label="Projects"
            description="Project aktif dan berjalan."
          />
          <MetricCard
            label="Invoices"
            description="Status invoice dan tagihan."
          />
          <MetricCard
            label="Clients"
            description="Data klien yang dikelola."
          />
        </div>
      </DashboardSection>

      {/* Operational Zone */}
      <DashboardSection
        title="Operasional"
        description="Status pekerjaan aktif dan alur transaksi berjalan."
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <OperationalPanel
            title="Project Operations"
            description="Pantau progres project, milestone, tugas, revisi, dan kesiapan delivery."
          >
            <DashboardDataState
              status="empty"
              title="Belum ada data operasional."
              description="Data operasional akan tampil di sini setelah aktivitas dimulai."
            />
          </OperationalPanel>

          <OperationalPanel
            title="Financial Operations"
            description="Pantau invoice, pembayaran, piutang, dan aktivitas keuangan operasional."
          >
            <DashboardDataState
              status="empty"
              title="Belum ada data operasional."
              description="Data operasional akan tampil di sini setelah aktivitas dimulai."
            />
          </OperationalPanel>
        </div>
      </DashboardSection>

      {/* Activity / Attention Zone */}
      <DashboardSection
        title="Perhatian & Aktivitas"
        description="Pemberitahuan penting dan riwayat aktivitas terkini."
      >
        <ActivityPanel
          title="Log Aktivitas & Peringatan"
          description="Pantau aktivitas sistem, perhatian operasional, dan tenggat yang memerlukan tindak lanjut."
        >
          <DashboardDataState
            status="empty"
            title="Belum ada aktivitas."
            description="Aktivitas dan perhatian operasional akan tampil di sini setelah data tersedia."
          />
        </ActivityPanel>
      </DashboardSection>
    </PageLayout>
  );
}


