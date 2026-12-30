import { notFound } from 'next/navigation';
import { PageLayout } from '@/components/page';
import { InvoiceDetailClient } from '@/components/finance/InvoiceDetailClient';
import { getInvoice } from '@/lib/finance/service';
import { invoiceSheet, mailsFor } from '@/lib/mails/service';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const detail = await getInvoice(id);
  if (!detail.success) {
    if (detail.error.code === 'NOT_FOUND') notFound();
    return <PageLayout><p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Invoice gagal dimuat: {detail.error.message}</p></PageLayout>;
  }
  const [agreed, mails] = await Promise.all([invoiceSheet(id), mailsFor([id])]);
  return <PageLayout><InvoiceDetailClient {...detail.data} project={agreed?.project ? { id: agreed.project.id, name: agreed.project.name, total: Number(agreed.total) } : null} mails={mails} /></PageLayout>;
}
