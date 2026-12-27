import Link from 'next/link';
import { LoadError } from '@/components/finance/MoneyParts';
import { PageHeader, PageLayout } from '@/components/page';
import { rupiah } from '@/lib/finance/format';
import { loadMoney } from '@/lib/finance/service';

const cell = 'px-4 py-3 text-right tabular-nums';
const tone = (value: number) => (value < 0 ? 'text-danger' : 'text-foreground');

export default async function FinanceProfitabilityPage() {
  const book = await loadMoney();
  return (
    <PageLayout>
      <PageHeader title="Laba proyek" description="Proyek mana yang menguntungkan, dihitung dari uang yang sudah masuk dan biayanya." />
      {!book.success ? <LoadError message={book.error.message} />
        : book.data.projects.length === 0 ? <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Belum ada proyek. Buat proyek dari penawaran yang sudah terbit supaya uang dan biayanya terhubung sendiri.</p> : (
          <>
            <div className="overflow-x-auto rounded-lg border border-border bg-surface">
              <table className="w-full min-w-[44rem] text-sm">
                <thead><tr className="border-b border-border text-muted-foreground"><th className="px-4 py-3 text-left font-medium">Proyek</th><th className={`${cell} font-medium`}>Nilai disepakati</th><th className={`${cell} font-medium`}>Sudah diterima</th><th className={`${cell} font-medium`}>Biaya</th><th className={`${cell} font-medium`}>Laba saat ini</th><th className={`${cell} font-medium`}>Laba kalau lunas</th></tr></thead>
                <tbody>{book.data.projects.map((project) => (
                  <tr key={project.id} className="border-b border-border/70 last:border-0">
                    <td className="px-4 py-3"><Link href={`/projects/${project.id}`} className="font-medium text-foreground hover:underline">{project.name}</Link><span className="block text-muted-foreground">{project.clientName}</span></td>
                    <td className={`${cell} text-foreground`}>{project.agreed === null ? 'Tanpa penawaran' : rupiah(project.agreed)}</td>
                    <td className={`${cell} text-foreground`}>{rupiah(project.received)}</td>
                    <td className={`${cell} text-foreground`}>{rupiah(project.spent)}</td>
                    <td className={`${cell} font-semibold ${tone(project.now)}`}>{rupiah(project.now)}</td>
                    <td className={`${cell} ${tone(project.expected ?? 0)}`}>{project.expected === null ? '-' : rupiah(project.expected)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <p className="text-sm text-muted-foreground">Uang masuk terhubung lewat penawaran proyeknya, jadi invoice yang dibuat tanpa penawaran tidak terhitung di sini. Biaya terhubung kalau kamu memilih proyeknya saat mencatat pengeluaran.</p>
          </>
        )}
    </PageLayout>
  );
}
