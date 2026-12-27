import { CreditNotes } from '@/components/finance/CreditNotes';
import { LoadError } from '@/components/finance/MoneyParts';
import { PageHeader, PageLayout } from '@/components/page';
import { listCreditNotes, listInvoices } from '@/lib/finance/service';

export default async function CreditNotesPage({ searchParams }: { searchParams: Promise<{ invoice?: string }> }) {
  const [{ invoice }, notes, invoices] = await Promise.all([searchParams, listCreditNotes(), listInvoices()]);
  return (
    <PageLayout>
      <PageHeader title="Nota kredit" description="Mengurangi tagihan yang sudah terbit, misalnya karena ada pekerjaan yang batal. Kalau yang salah catatan pembayarannya, batalkan catatannya di halaman invoice." />
      {!notes.success ? <LoadError message={notes.error.message} /> : !invoices.success ? <LoadError message={invoices.error.message} /> : <CreditNotes notes={notes.data} invoices={invoices.data} initialInvoiceId={invoice} />}
    </PageLayout>
  );
}
