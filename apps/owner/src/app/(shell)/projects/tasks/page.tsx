import { PageHeader, PageLayout } from '@/components/page';
import { TaskListClient } from '@/components/projects/TaskListClient';
import { jakartaDate } from '@/lib/finance/format';
import { listOpenTasks } from '@/lib/projects/service';

export default async function TasksPage() {
  const result = await listOpenTasks();
  return (
    <PageLayout>
      <PageHeader title="Tasks" description="Tugas yang belum selesai dari semua proyek berjalan." />
      {!result.success ? <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Tugas gagal dimuat: {result.error.message}</p>
        : result.data.length === 0 ? <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Tidak ada tugas yang menunggu. Tambahkan tugas dari halaman proyeknya.</p>
        : <TaskListClient tasks={result.data} today={jakartaDate()} weekEnd={jakartaDate(7)} />}
    </PageLayout>
  );
}
