import Link from 'next/link';
import { Button } from '@ruang-digital/ui/components/button';
import { PageHeader, PageLayout } from '@/components/page';
import { describeLog } from '@/lib/activity/describe';
import { getAuthorizedWorkspace } from '@/lib/crm/auth';
import { longDate } from '@/lib/finance/format';
import { createClient } from '@/lib/supabase/server';

const SIZE = 50;
const TIME = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ halaman?: string }> }) {
  const page = Math.min(Math.max(Math.trunc(Number((await searchParams).halaman)) || 1, 1), 1000);
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  // One extra row tells whether there is an older page.
  const { data, error } = owner.success ? await supabase.from('audit_logs').select('*').eq('workspace_id', owner.data.workspaceId).order('created_at', { ascending: false }).order('id').range((page - 1) * SIZE, page * SIZE) : { data: null, error: true };
  const rows = (data ?? []).slice(0, SIZE).map((row) => ({ ...describeLog(row), id: row.id, at: row.created_at, day: longDate(row.created_at) }));
  const days = [...new Set(rows.map((row) => row.day))];
  return (
    <PageLayout>
      <PageHeader title="Riwayat aktivitas" description="Perubahan penting di ruang kontrol dan yang dikirim klien. Tercatat sendiri, dan nomor rekening tidak ditampilkan di sini." />
      {error ? <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Riwayat belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.</p>
        : rows.length === 0 ? <p className="rounded-lg border border-dashed border-border bg-surface p-6 text-sm text-muted-foreground">Belum ada riwayat di halaman ini.</p>
        : days.map((day) => (
          <section key={day}>
            <h2 className="mb-2 font-semibold text-foreground">{day}</h2>
            <ul className="divide-y divide-border/70 rounded-lg border border-border bg-surface px-4 text-sm sm:px-5">{rows.filter((row) => row.day === day).map((row) => (
              <li key={row.id} className="flex gap-4 py-2.5"><time dateTime={row.at} className="shrink-0 tabular-nums text-muted-foreground">{TIME.format(new Date(row.at))}</time>
                <p className="min-w-0 text-foreground">{row.text}{row.name && <span className="font-medium">, {row.href ? <Link href={row.href} className="hover:underline">{row.name}</Link> : row.name}</span>}{row.note && <span className="block text-muted-foreground">{row.note}</span>}</p></li>
            ))}</ul>
          </section>
        ))}
      <div className="flex gap-2">{page > 1 && <Button asChild variant="outline"><Link href={`/activity?halaman=${page - 1}`}>Lebih baru</Link></Button>}{(data?.length ?? 0) > SIZE && <Button asChild variant="outline"><Link href={`/activity?halaman=${page + 1}`}>Lebih lama</Link></Button>}</div>
    </PageLayout>
  );
}
