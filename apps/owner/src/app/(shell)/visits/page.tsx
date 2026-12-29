import { LineChart } from '@/components/charts/LineChart';
import { PageHeader, PageLayout } from '@/components/page';
import { jakartaDate, WEBSITE_URL } from '@/lib/finance/format';
import { listPortfolio } from '@/lib/portfolio/service';
import { listVisits } from '@/lib/visits/service';
import { summarizeVisits } from '@/lib/visits/summary';

const PAGES: Record<string, string> = { '/': 'Beranda', '/portfolio': 'Karya', '/services': 'Layanan', '/etalase': 'Etalase', '/boxqu': 'BoxQu', '/request': 'Kirim kebutuhan', '/contact': 'Kontak', '/ulasan': 'Beri ulasan', '/privasi': 'Privasi', '/undangan/buat': 'Buat undangan' };
const slugOf = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cell = 'py-2.5 text-right tabular-nums text-foreground';

export default async function VisitsPage() {
  const [visits, works] = await Promise.all([listVisits(), listPortfolio()]);
  if (!visits.success) return <PageLayout><PageHeader title="Pengunjung" description="Siapa saja yang mampir ke situs, dihitung per hari." /><p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{visits.error.message}</p></PageLayout>;
  const summary = summarizeVisits(visits.data, jakartaDate());
  const names = new Map(works.success ? works.data.map((work) => [slugOf(work.title), work.title]) : []);
  const figures = [['Pengunjung hari ini', String(summary.today)], ['Rata-rata sehari, 7 hari terakhir', summary.average.toLocaleString('id-ID', { maximumFractionDigits: 1 })]];
  return (
    <PageLayout>
      <PageHeader title="Pengunjung" description="Berapa orang yang membuka situs Ruang Digital, 30 hari terakhir." />
      <ul className="grid grid-cols-2 gap-3 xl:gap-4">{figures.map(([label, value]) => <li key={label} className="rounded-lg border border-border bg-surface p-4"><span className="block text-sm text-muted-foreground">{label}</span><span className="mt-1 block text-2xl font-semibold tabular-nums text-foreground">{value}</span></li>)}</ul>
      <LineChart title="Pengunjung per hari" labels={summary.labels} series={[{ name: 'Pengunjung', values: summary.values }]} unit="orang" period="Hari" note="Satu orang dihitung sekali per hari. Robot dan perangkat yang kamu tandai tidak ikut dihitung." />
      <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <h2 className="font-semibold text-foreground">Jangan hitung kunjunganku</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Tekan sekali di tiap browser yang kamu pakai, di laptop dan di HP. Situs akan terbuka dan memberi tahu bahwa perangkat itu sudah ditandai. Ulangi kalau riwayat browsernya dihapus.</p>
        </div>
        <a href={`${WEBSITE_URL}/#ini-saya`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Tandai perangkat ini</a>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-surface p-4 sm:p-5">
          <h2 className="font-semibold text-foreground">Karya yang paling diminati</h2>
          {summary.works.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Belum ada karya yang dibuka. Bagikan tautan salah satu karyamu untuk memulai.</p> : (
            <table className="mt-2 w-full text-sm"><thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left font-medium">Karya</th><th className="py-2 text-right font-medium">Ceritanya dibaca</th><th className="py-2 text-right font-medium">Karyanya dibuka</th></tr></thead>
              <tbody>{summary.works.map((work) => <tr key={work.slug} className="border-b border-border/60"><td className="py-2.5 pr-3 text-foreground">{names.get(work.slug) ?? work.slug}</td><td className={cell}>{work.page}</td><td className={cell}>{work.opened}</td></tr>)}</tbody></table>
          )}
        </section>
        <section className="rounded-lg border border-border bg-surface p-4 sm:p-5">
          <h2 className="font-semibold text-foreground">Halaman yang dibuka</h2>
          {summary.pages.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Hitungan dimulai sejak fitur ini tayang.</p> : (
            <table className="mt-2 w-full text-sm"><thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left font-medium">Halaman</th><th className="py-2 text-right font-medium">Pengunjung</th></tr></thead>
              <tbody>{summary.pages.map((page) => <tr key={page.path} className="border-b border-border/60"><td className="py-2.5 pr-3 text-foreground">{PAGES[page.path] ?? (page.path.startsWith('klik/beli-') ? `Tombol beli ${page.path.slice(10).replaceAll('-', ' ')}` : page.path.startsWith('/etalase/') ? `Produk ${page.path.slice(9).replaceAll('-', ' ')}` : page.path)}</td><td className={cell}>{page.visitors}</td></tr>)}</tbody></table>
          )}
        </section>
      </div>
    </PageLayout>
  );
}
