'use client';

import { useRef, useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Ban, Copy, Download, FlaskConical, MessageCircle, Printer, Send, Trash2, Undo2 } from 'lucide-react';
import { localPhone } from '@ruang-digital/business';
import { Button } from '@ruang-digital/ui/components/button';
import type { CrmResult } from '@ruang-digital/types';
import type { InvoiceDetail } from '@/lib/finance/service';
import { deleteInvoiceAction, issueInvoiceAction, markInvoicePracticeAction, recordPaymentAction, reversePaymentAction, voidInvoiceAction } from '@/lib/finance/actions';
import { PAYMENT_METHOD, jakartaDate, longDate, paymentLink, rupiah, shortDate } from '@/lib/finance/format';
import { ConfirmModal } from '@/components/crm/ConfirmModal';
import { InvoiceForm } from './InvoiceForm';
import { PracticeBadge } from './PracticeMark';
import { InvoiceStatusBadge } from './InvoiceStatusBadge';
import { ReasonDialog } from './ReasonDialog';
import { MailNote } from '@/components/mails/MailNote';
import type { MailState } from '@/lib/mails/service';
import { MoneyInput } from '@/components/form/MoneyInput';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
type Dialog = { kind: 'issue' } | { kind: 'void' } | { kind: 'delete' } | { kind: 'practice' } | { kind: 'reverse'; paymentId: string; amount: number } | null;

export function InvoiceDetailClient({ invoice, items, payments, credits, project, mails }: InvoiceDetail & { project: { id: string; name: string; total: number } | null; mails: MailState[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const requestId = useRef('');
  const balance = Number(invoice.balance);
  const link = paymentLink(invoice.public_token);
  const phone = invoice.client_phone?.replace(/\D/g, '').replace(/^0/, '62') ?? '';
  const chat = `https://wa.me/${phone}?text=${encodeURIComponent(`Halo ${invoice.client_name}, berikut invoice ${invoice.invoice_number} sebesar ${rupiah(balance)}${invoice.due_date ? `, jatuh tempo ${longDate(invoice.due_date)}` : ''}. Rincian dan cara bayarnya ada di sini: ${link}`)}`;

  function run<T>(work: () => Promise<CrmResult<T>>, success: string, after?: () => void) {
    setMessage(null);
    start(async () => {
      try {
        const result = await work();
        setDialog(null);
        setMessage({ error: !result.success, text: result.success ? success : result.error.message });
        if (result.success) { after?.(); router.refresh(); }
      } catch { setDialog(null); setMessage({ error: true, text: 'Koneksi terputus. Muat ulang halaman dan periksa hasilnya sebelum mencoba lagi.' }); }
    });
  }

  function removeInvoice() {
    setMessage(null);
    start(async () => {
      try {
        const result = await deleteInvoiceAction(invoice.id);
        if (result.success) { router.push('/finance/invoices'); router.refresh(); return; }
        setDialog(null);
        setMessage({ error: true, text: result.error.message });
      } catch { setDialog(null); setMessage({ error: true, text: 'Koneksi terputus. Muat ulang halaman dan periksa hasilnya sebelum mencoba lagi.' }); }
    });
  }

  function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    // The same id is sent again after a lost connection, so one payment is never recorded twice.
    requestId.current ||= crypto.randomUUID();
    run(() => recordPaymentAction({ requestId: requestId.current, invoiceId: invoice.id, amount: Number(data.get('amount')), method: String(data.get('method')), paidOn: String(data.get('paidOn')), reference: String(data.get('reference') || '') || null }),
      'Pembayaran tercatat.', () => { requestId.current = ''; form.reset(); });
  }

  return (
    <>
      <div className="space-y-6 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/finance/invoices" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden="true" />Kembali ke invoice</Link>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={pending} onClick={() => (dirty ? setMessage({ error: true, text: 'Simpan draft dulu.' }) : setDialog({ kind: 'practice' }))}><FlaskConical aria-hidden="true" />{invoice.is_practice ? 'Jadikan sungguhan' : 'Tandai uji coba'}</Button>
            {invoice.status !== 'VOID' && Number(invoice.paid) === 0 && !invoice.is_practice && <Button variant="outline" disabled={pending} onClick={() => setDialog({ kind: 'void' })}><Ban aria-hidden="true" />Batalkan</Button>}
            {payments.every((payment) => payment.is_test) && <Button variant="outline" className="text-danger" disabled={pending} onClick={() => setDialog({ kind: 'delete' })}><Trash2 aria-hidden="true" />Hapus</Button>}
            <Button asChild variant="outline"><a href={`/api/invoice/${invoice.id}`} target="_blank" rel="noopener" onClick={(event) => { if (dirty) { event.preventDefault(); setMessage({ error: true, text: 'Simpan draft dulu supaya perubahan ikut tercetak.' }); } }}><Printer aria-hidden="true" />Lihat dan cetak</a></Button>
            <Button asChild variant="outline"><a href={`/api/invoice/${invoice.id}?unduh`} download onClick={(event) => { if (dirty) { event.preventDefault(); setMessage({ error: true, text: 'Simpan draft dulu supaya perubahan ikut tersimpan.' }); } }}><Download aria-hidden="true" />Unduh PDF</a></Button>
            {invoice.status === 'DRAFT' && <Button disabled={pending} onClick={() => (dirty ? setMessage({ error: true, text: 'Simpan draft dulu sebelum menerbitkan.' }) : setDialog({ kind: 'issue' }))}><Send aria-hidden="true" />Terbitkan</Button>}
          </div>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-border bg-surface p-5 sm:p-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold text-foreground">{invoice.invoice_number ?? 'Draft invoice'}</h1><InvoiceStatusBadge status={invoice.payment_status} />{invoice.is_practice && <PracticeBadge />}</div>
            {invoice.is_practice && <p className="text-sm text-muted-foreground">Tidak masuk hitungan uang dan tidak memakai nomor resmi.</p>}
            <p className="text-sm text-foreground">Untuk <Link href={`/crm/clients/${invoice.client_id}`} className="font-semibold hover:underline">{invoice.client_name}</Link></p>
            {[invoice.client_phone && localPhone(invoice.client_phone), invoice.client_email, invoice.client_address].some(Boolean) && <p translate="no" className="text-sm text-muted-foreground">{[invoice.client_phone && localPhone(invoice.client_phone), invoice.client_email, invoice.client_address].filter(Boolean).join(', ')}</p>}
            {project && <p className="text-sm text-muted-foreground"><Link href={`/projects/${project.id}`} className="font-medium text-foreground hover:underline">{project.name}</Link>, <span>{`di PDF tertulis harga penuh ${rupiah(project.total)} dikurangi uang muka`}</span></p>}
            {invoice.issued_at && <p className="text-sm text-muted-foreground">{`Diterbitkan ${longDate(invoice.issued_at)}`}</p>}
            {invoice.due_date && <p className="text-sm text-muted-foreground">Jatuh tempo {longDate(invoice.due_date)}</p>}
            {invoice.void_reason && <p className="text-sm text-muted-foreground">Alasan dibatalkan: {invoice.void_reason}</p>}
          </div>
          <dl className="grid grid-cols-[auto_auto] gap-x-6 gap-y-1 text-sm tabular-nums">
            {Number(invoice.discount) > 0 && <><dt className="text-muted-foreground">Subtotal</dt><dd className="text-right text-foreground">{rupiah(Number(invoice.total) + Number(invoice.discount))}</dd><dt className="text-muted-foreground">Potongan kode unik</dt><dd className="text-right text-foreground">−{rupiah(invoice.discount)}</dd></>}
            <dt className="text-muted-foreground">Total</dt><dd className="text-right font-semibold text-foreground">{rupiah(invoice.total)}</dd>
            <dt className="text-muted-foreground">Sudah dibayar</dt><dd className="text-right text-foreground">{rupiah(invoice.paid)}</dd>
            {Number(invoice.credited) > 0 && <><dt className="text-muted-foreground">Dikurangi nota kredit</dt><dd className="text-right text-foreground">{rupiah(invoice.credited)}</dd></>}
            <dt className="self-end text-muted-foreground">Sisa</dt><dd className="text-right text-xl font-bold text-foreground">{rupiah(invoice.status === 'VOID' ? 0 : balance)}</dd>
          </dl>
        </div>
        {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}

        {invoice.status === 'DRAFT' ? <InvoiceForm key={invoice.updated_at} invoice={invoice} items={items} onDirty={setDirty} /> : (
          <section className="overflow-x-auto rounded-lg border border-border bg-surface p-5 sm:p-6">
            <table className="w-full text-sm tabular-nums">
              <thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="py-2 pr-3">Pekerjaan</th><th className="py-2 pr-3 text-right">Jumlah</th><th className="py-2 pr-3 text-right">Harga</th><th className="py-2 text-right">Total</th></tr></thead>
              <tbody>{items.map((item) => <tr key={item.id} className="border-b border-border/70"><td className="min-w-44 py-3 pr-3 text-foreground">{item.description.split('\n').map((line, index) => <span key={index} className={index ? 'block text-xs text-muted-foreground' : 'block'}>{line}</span>)}</td><td className="whitespace-nowrap py-3 pr-3 text-right">{Number(item.quantity).toLocaleString('id-ID')} {item.unit}</td><td className="whitespace-nowrap py-3 pr-3 text-right">{rupiah(item.unit_price)}</td><td className="whitespace-nowrap py-3 text-right font-medium text-foreground">{rupiah(item.total)}</td></tr>)}</tbody>
            </table>
            {invoice.notes && <p className="mt-4 whitespace-pre-wrap text-sm text-muted-foreground">{invoice.notes}</p>}
          </section>
        )}

        {invoice.status === 'ISSUED' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="min-w-0 space-y-4 rounded-lg border border-border bg-surface p-5 sm:p-6">
              <h2 className="font-semibold text-foreground">Kirim ke klien</h2>
              <p className="text-sm text-muted-foreground">Klien membuka tautan ini untuk melihat tagihan dan membayar. Siapa pun yang punya tautannya bisa melihat invoice ini.</p>
              <p className="break-all rounded-md bg-muted p-3 text-xs text-foreground">{link}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => navigator.clipboard.writeText(link).then(() => setMessage({ error: false, text: 'Tautan disalin.' }), () => setMessage({ error: true, text: 'Tautan tidak bisa disalin otomatis. Salin manual dari kotak di atas.' }))}><Copy aria-hidden="true" />Salin tautan</Button>
                {phone && balance > 0 && <Button variant="outline" asChild><a href={chat} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />Kirim lewat WhatsApp</a></Button>}
              </div>
              {project && <MailNote key={balance > 0 ? 'BILL' : 'PAID'} kind={balance > 0 ? 'BILL' : 'PAID'} refId={invoice.id} mail={mails.find((mail) => mail.kind === (balance > 0 ? 'BILL' : 'PAID')) ?? null} email={invoice.client_email ?? null} clientId={invoice.client_id} />}
            </section>
            {balance > 0 && (
              <form onSubmit={record} className="min-w-0 space-y-4 rounded-lg border border-border bg-surface p-5 sm:p-6">
                <h2 className="font-semibold text-foreground">Catat pembayaran di luar tautan</h2>
                <p className="text-sm text-muted-foreground">Catat setelah uangnya benar-benar masuk. Cek dulu di mutasi bank atau aplikasi e-wallet, jangan hanya dari foto bukti transfer.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm text-muted-foreground">Jumlah (Rp)<MoneyInput key={balance} name="amount" required defaultValue={balance} className={field} /></label>
                  <label className="text-sm text-muted-foreground">Tanggal diterima<input name="paidOn" type="date" required max={jakartaDate()} defaultValue={jakartaDate()} className={field} /></label>
                  <label className="text-sm text-muted-foreground">Cara bayar<select name="method" className={field}><option value="BANK_TRANSFER">Transfer bank</option><option value="E_WALLET">E-wallet atau QRIS</option><option value="CASH">Tunai</option><option value="OTHER">Lainnya</option></select></label>
                  <label className="text-sm text-muted-foreground">Keterangan (boleh kosong)<input name="reference" maxLength={200} className={field} /></label>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><Button type="submit" disabled={pending}>{pending ? 'Memproses...' : 'Catat pembayaran'}</Button><Link href={`/finance/credit-notes?invoice=${invoice.id}`} className="text-sm font-medium text-accent-text hover:underline">Kurangi tagihan dengan nota kredit</Link></div>
              </form>
            )}
          </div>
        )}

        {credits.length > 0 && (
          <section className="rounded-lg border border-border bg-surface p-5 sm:p-6">
            <h2 className="mb-2 font-semibold text-foreground">Nota kredit</h2>
            <ul>{credits.map((credit) => <li key={credit.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 py-3 text-sm last:border-0"><div><p className="font-semibold text-foreground">{credit.credit_number}</p><p className="text-muted-foreground">{shortDate(credit.created_at)}, {credit.reason}</p></div><span className="font-semibold tabular-nums text-foreground">−{rupiah(credit.amount)}</span></li>)}</ul>
          </section>
        )}

        {payments.length > 0 && (
          <section className="rounded-lg border border-border bg-surface p-5 sm:p-6">
            <h2 className="mb-2 font-semibold text-foreground">Riwayat pembayaran</h2>
            <ul>{payments.map((payment) => (
              <li key={payment.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 py-3 text-sm last:border-0">
                <div><p className={`font-semibold tabular-nums ${payment.status === 'REVERSED' ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{rupiah(payment.allocated)}</p>
                  <p className="text-muted-foreground">{shortDate(payment.paid_at)}, {PAYMENT_METHOD[payment.method]}{payment.reference ? ` (${payment.reference})` : ''}</p>
                  {payment.is_test && <p className="font-medium text-warning">Uji coba, bukan uang sungguhan</p>}
                  {payment.reversal_reason && <p className="text-muted-foreground">Dibatalkan: {payment.reversal_reason}</p>}</div>
                {payment.status === 'VALID' && <Button variant="outline" size="sm" disabled={pending} onClick={() => setDialog({ kind: 'reverse', paymentId: payment.id, amount: payment.allocated })}><Undo2 aria-hidden="true" />Batalkan catatan</Button>}
              </li>
            ))}</ul>
          </section>
        )}
      </div>
      <ConfirmModal isOpen={dialog?.kind === 'issue'} title="Terbitkan invoice ini?" description={invoice.is_practice ? 'Invoice mendapat nomor uji coba. Nomor resmi tidak terpakai.' : project && invoice.client_email ? 'Ini tagihan terakhir project. Kalau email sudah menyala, klien langsung dikabari bahwa project-nya sudah jadi, jadi terbitkan setelah hasilnya siap. Isinya tidak bisa diubah lagi.' : 'Invoice mendapat nomor resmi dan isinya tidak bisa diubah lagi. Setelah itu tautan bayarnya aktif.'} confirmLabel="Terbitkan" isLoading={pending} onCancel={() => setDialog(null)} onConfirm={() => run(() => issueInvoiceAction(invoice.id), 'Invoice terbit. Tautan bayarnya siap dikirim.')} />
      <ConfirmModal isOpen={dialog?.kind === 'practice'} title={invoice.is_practice ? 'Jadikan invoice sungguhan?' : 'Tandai sebagai uji coba?'} description={invoice.is_practice ? 'Invoice masuk hitungan uang dan memakai nomor resmi. Pembayaran yang kamu catat sendiri ikut dihitung.' : 'Invoice dan pembayaran yang kamu catat sendiri keluar dari hitungan uang. Nomor resminya dilepas.'} confirmLabel={invoice.is_practice ? 'Jadikan sungguhan' : 'Tandai uji coba'} isLoading={pending} onCancel={() => setDialog(null)} onConfirm={() => run(() => markInvoicePracticeAction(invoice.id, !invoice.is_practice), invoice.is_practice ? 'Sekarang invoice sungguhan.' : 'Ditandai uji coba.')} />
      <ConfirmModal isOpen={dialog?.kind === 'delete'} title={`Hapus ${invoice.invoice_number ?? 'draft invoice'} selamanya?`} description={`Invoice ${rupiah(invoice.total)} untuk ${invoice.client_name} hilang dan tidak bisa dikembalikan${invoice.status === 'ISSUED' ? ', dan tautan bayarnya mati' : ''}.${invoice.is_practice ? '' : ' Kalau invoicenya sudah dikirim ke klien, pilih Batalkan supaya riwayatnya tetap ada.'}`} confirmLabel="Hapus selamanya" variant="danger" isLoading={pending} onCancel={() => setDialog(null)} onConfirm={removeInvoice} />
      {dialog?.kind === 'void' && <ReasonDialog title="Batalkan invoice ini?" description="Invoice tetap ada di riwayat dengan status dibatalkan. Tindakan ini tidak bisa diurungkan." confirmLabel="Batalkan invoice" pending={pending} onCancel={() => setDialog(null)} onConfirm={(reason) => run(() => voidInvoiceAction(invoice.id, reason), 'Invoice dibatalkan.')} />}
      {dialog?.kind === 'reverse' && <ReasonDialog title={`Batalkan catatan ${rupiah(dialog.amount)}?`} description="Pakai ini hanya kalau pencatatannya salah. Sisa tagihan akan bertambah lagi. Uang yang sudah masuk tidak ikut dikembalikan." confirmLabel="Batalkan catatan" pending={pending} onCancel={() => setDialog(null)} onConfirm={(reason) => run(() => reversePaymentAction(dialog.paymentId, reason), 'Catatan pembayaran dibatalkan.')} />}
    </>
  );
}
