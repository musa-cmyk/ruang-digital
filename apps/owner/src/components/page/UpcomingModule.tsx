import Link from 'next/link';
import { Hammer } from 'lucide-react';
import { PageHeader } from './PageHeader';
import { PageLayout } from './PageLayout';

export function UpcomingModule({ title, purpose }: { title: string; purpose: string }) {
  return (
    <PageLayout>
      <PageHeader title={title} description={purpose} />
      <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-border bg-surface p-6 sm:p-8">
        <Hammer className="size-6 text-muted-foreground" aria-hidden="true" />
        <p className="font-semibold text-foreground">Modul ini belum dibuat</p>
        <p className="max-w-lg text-sm text-muted-foreground">Belum ada data yang bisa dilihat atau diisi di sini. Yang sudah bisa dipakai: Inbox, Clients, Leads, Services, Quotations, Projects, Tasks, Invoices, Payments, dan Settings.</p>
        <Link href="/inbox" className="text-sm font-semibold text-accent-text hover:underline">Buka Inbox</Link>
      </div>
    </PageLayout>
  );
}
