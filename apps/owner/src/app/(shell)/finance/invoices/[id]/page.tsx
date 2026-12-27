import { notFound } from 'next/navigation';
import { PageLayout } from '@/components/page';
import { InvoiceDetailClient } from '@/components/finance/InvoiceDetailClient';
import { getInvoice } from '@/lib/finance/service';
import { getBusinessSettingsSnapshot } from '@/lib/settings/service';
import { listEWallets } from '@/lib/settings/wallets';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [detail, settings, wallets] = await Promise.all([getInvoice(id), getBusinessSettingsSnapshot(), listEWallets()]);
  if (!detail.success) {
    if (detail.error.code === 'NOT_FOUND') notFound();
    return <PageLayout><p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Invoice gagal dimuat: {detail.error.message}</p></PageLayout>;
  }
  const bank = settings.success ? settings.data.bankAccounts.find((account) => account.is_default && account.status === 'ACTIVE') ?? null : null;
  return <PageLayout><InvoiceDetailClient {...detail.data} business={settings.success ? settings.data.businessProfile : null} bank={bank} wallets={wallets.success ? wallets.data.filter((wallet) => wallet.is_active) : []} /></PageLayout>;
}
