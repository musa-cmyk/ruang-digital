import { PageLayout } from '@/components/page';

/** Shown at once after a menu click, for every page without its own skeleton. */
export default function ShellLoading() {
  return (
    <PageLayout role="status" aria-label="Memuat halaman">
      <div className="space-y-2.5">
        <div className="h-7 w-44 rounded bg-muted" />
        <div className="h-4 w-72 max-w-full rounded bg-muted" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => <div key={item} className="h-24 rounded-lg border border-border bg-surface" />)}
      </div>
      <div className="h-80 rounded-lg border border-border bg-surface" />
    </PageLayout>
  );
}
