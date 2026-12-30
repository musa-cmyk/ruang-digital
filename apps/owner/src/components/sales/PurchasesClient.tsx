'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ExternalLink, MessageCircle, ReceiptText, X } from 'lucide-react';
import { PAY_WAYS, TEMPLATE_CODES, type PayWay } from '@ruang-digital/business';
import type { CrmResult } from '@ruang-digital/types';
import { Button } from '@ruang-digital/ui/components/button';
import { MailNote } from '@/components/mails/MailNote';
import type { MailState } from '@/lib/mails/service';
import { useConfirm } from '@/components/crm/useConfirm';
import { rupiah, shortDate, whatsappNumber } from '@/lib/finance/format';
import { cancelPurchaseAction, confirmPurchaseAction } from '@/lib/purchases/actions';
import type { Purchase } from '@/lib/purchases/service';

const WAY: Record<PayWay, string> = { QRIS: 'QRIS', DANA: 'DANA', OVO: 'OVO', GOPAY: 'GoPay', BANK: 'Rekening bank' };
const PAID_SHOWN = 10;

export function PurchasesClient({ items, mails, stock, siteUrl }: { items: Purchase[]; mails: MailState[]; stock: string[] | null; siteUrl: string }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [ways, setWays] = useState<Record<string, PayWay>>({});
  const [more, setMore] = useState(false);
  const claimed = items.filter((item) => item.status === 'CLAIMED'), waiting = items.filter((item) => item.status === 'WAITING'), paid = items.filter((item) => item.status === 'PAID');
  const run = (work: () => Promise<CrmResult<null>>, success: string) => {
    setMessage(null);
    start(async () => {
      try { const result = await work(); setMessage({ error: !result.success, text: result.success ? success : result.error.message }); if (result.success) router.refresh(); }
      catch { setMessage({ error: true, text: 'Belum tersimpan. Periksa koneksi, lalu coba lagi.' }); }
    });
  };
  const way = (item: Purchase) => ways[item.id] ?? item.method ?? 'QRIS';
  const missing = (item: Purchase) => (stock ? [...(item.all_templates ? TEMPLATE_CODES : []), ...item.codes].filter((code) => !stock.includes(code)) : []);
  const page = (item: Purchase) => `${siteUrl}/beli/${item.token}`;
  const send = (item: Purchase) => `https://wa.me/${whatsappNumber(item.buyer_phone)}?text=${encodeURIComponent(item.status === 'PAID' ? `Halo ${item.buyer_name}, pembayaranmu sudah kami terima. Terima kasih.\n\nInvoice dan berkasnya bisa diunduh di sini:\n${page(item)}\n\nSimpan tautannya, dan jangan bagikan ke orang lain.` : `Halo ${item.buyer_name}, soal pembelian nomor ${item.number} di Ruang Digital, ${rupiah(item.amount)}: `)}`;

  async function confirm(item: Purchase) {
    if (await ask({ title: `${rupiah(item.amount)} sudah masuk?`, description: `Lihat dulu di ${WAY[way(item)]}, jumlahnya harus sama persis. Setelah kamu tekan, invoice, catatan pembayaran, dan kunci unduhan ${item.buyer_name} langsung jadi.`, confirmLabel: 'Ya, sudah masuk' })) run(() => confirmPurchaseAction(item.id, way(item)), `Lunas. ${item.buyer_name} sudah bisa mengunduh invoice dan berkasnya.`);
  }
  async function cancel(item: Purchase) {
    if (await ask({ title: `Batalkan pembelian ${item.buyer_name}?`, description: 'Pakai ini kalau uangnya memang tidak pernah masuk. Halaman bayarnya ditutup.', confirmLabel: 'Batalkan', variant: 'danger' })) run(() => cancelPurchaseAction(item.id), 'Pembelian dibatalkan.');
  }

  const row = (item: Purchase) => (
    <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 text-sm">
      <div className="min-w-0 flex-1 basis-64 space-y-1">
        <p className="font-semibold text-foreground"><span className="tabular-nums">{rupiah(item.amount)}</span>, <span translate="no">{item.buyer_name}</span></p>
        <p className="text-muted-foreground"><span>{item.title}</span></p>
        <p className="text-muted-foreground"><span>{`Nomor ${item.number}`}</span>, <span>{shortDate(item.paid_at ?? item.claimed_at ?? item.created_at)}</span>{item.method && <>, <span>{WAY[item.method]}</span></>}</p>
        {item.status === 'PAID' && item.buyer_email ? <MailNote kind="PURCHASE" refId={item.id} mail={mails.find((mail) => mail.ref_id === item.id) ?? null} email={item.buyer_email} /> : item.buyer_email && <p translate="no" className="text-muted-foreground">{item.buyer_email}</p>}
        {item.status !== 'WAITING' && missing(item).length > 0 && <p className="text-warning">{`Belum ada berkasnya di BoxQu: ${missing(item).join(', ')}.`}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {item.status !== 'PAID' && <><label className="sr-only" htmlFor={`lewat-${item.id}`}>Uangnya masuk lewat</label>
          <select id={`lewat-${item.id}`} className="h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground" value={way(item)} onChange={(event) => setWays({ ...ways, [item.id]: event.target.value as PayWay })}>{PAY_WAYS.map((id) => <option key={id} value={id}>{WAY[id]}</option>)}</select>
          <Button size="sm" variant={item.status === 'CLAIMED' ? 'default' : 'outline'} disabled={pending} onClick={() => void confirm(item)}><Check aria-hidden="true" />Uang sudah masuk</Button></>}
        {item.invoice_id && <Button asChild size="sm" variant="outline"><Link href={`/finance/invoices/${item.invoice_id}`}><ReceiptText aria-hidden="true" />Invoice</Link></Button>}
        {item.buyer_phone && <Button asChild size="sm" variant="outline"><a href={send(item)} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />WhatsApp</a></Button>}
        {item.status !== 'PAID' && <Button size="sm" variant="ghost" className="text-danger" disabled={pending} onClick={() => void cancel(item)} aria-label={`Batalkan pembelian ${item.buyer_name}`}><X aria-hidden="true" /></Button>}
      </div>
    </li>
  );
  const group = (title: string, rows: Purchase[]) => rows.length > 0 && <div className="mt-4 first-of-type:mt-3"><h3 className="text-sm font-medium text-muted-foreground">{title}</h3><ul className="divide-y divide-border/70">{rows.map(row)}</ul></div>;

  return (
    <section className="rounded-lg border border-border bg-surface p-4 sm:p-5">
      {dialog}
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold text-foreground">Pembelian template</h2><Button asChild size="sm" variant="outline"><a href={`${siteUrl}/beli`} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Lihat halaman beli</a></Button></div>
      {message && <p role={message.error ? 'alert' : 'status'} className={`mt-3 rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}
      {items.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Belum ada pembelian dari situs.</p>}
      {group('Bilang sudah bayar', claimed)}
      {group('Belum bayar', waiting)}
      {group('Lunas', more ? paid : paid.slice(0, PAID_SHOWN))}
      {!more && paid.length > PAID_SHOWN && <Button size="sm" variant="ghost" className="mt-2" onClick={() => setMore(true)}>{`Tampilkan ${paid.length - PAID_SHOWN} lagi`}</Button>}
    </section>
  );
}
