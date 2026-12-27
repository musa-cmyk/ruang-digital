'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CopyPlus, Pencil, Printer, Send, MessageCircle, Link2, Trash2, FolderKanban, FlaskConical } from 'lucide-react';
import { PracticeBadge } from '@/components/finance/PracticeMark';
import { Button } from '@ruang-digital/ui/components/button';
import type { BusinessProfileRead, QuotationRead, QuotationVersionRead, QuotationItemRead } from '@ruang-digital/types';
import { BillQuotation } from '@/components/finance/BillQuotation';
import { QuotationPrintDocument } from './QuotationPrintDocument';
import { installUnsavedNavigationGuard } from '@/lib/sales/unsaved-navigation';
import {
  updateDraftQuotationVersionAction,
  addQuotationItemAction,
  updateQuotationItemAction,
  deleteQuotationItemAction,
  deleteQuotationAction, markQuotationPracticeAction,
  issueQuotationVersionAction,
  createNewQuotationVersionAction,
} from '@/lib/sales/actions';
import { MoneyInput } from '@/components/form/MoneyInput';
import { useConfirm } from '@/components/crm/useConfirm';
import { quotationStatus } from '@/lib/sales/labels';
import { quotationLink, rupiah, shortDate, whatsappNumber } from '@/lib/finance/format';

interface Props {
  quotation: QuotationRead;
  selected: QuotationVersionRead;
  versions: QuotationVersionRead[];
  items: QuotationItemRead[];
  referenceName: string;
  referencePhone: string | null;
  business: BusinessProfileRead | null;
  catalog: CatalogChoice[];
}

/** A service or package that can fill in a quotation item. */
export interface CatalogChoice { id: string; group: string; label: string; description: string; price: number }

const idr = (amount: number) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 2,
}).format(amount);

const fieldStyle = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50';

/** The same promises the website makes under "Yang sering ditanyakan". Change both together. */
const STANDARD_TERMS = `Kesalahan dari pekerjaan kami diperbaiki gratis selama 30 hari setelah serah terima.
Setelah lunas, kode yang dibuat untuk klien menjadi milik klien, kecuali template yang juga dijual ke orang lain.
Biaya tahunan domain dan server ditanggung klien.`;

export function QuotationDetailClient({ quotation, selected, versions, items, referenceName, referencePhone, business, catalog }: Props) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const isDraft = selected.status === 'DRAFT';
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState('');
  const [notice, setNotice] = React.useState('');
  const [scope, setScope] = React.useState(selected.scope ?? '');
  const [timeline, setTimeline] = React.useState(selected.timeline ?? '');
  const [terms, setTerms] = React.useState(selected.payment_terms ?? '');
  const [revisions, setRevisions] = React.useState(selected.revision_terms ?? '');
  const [validUntil, setValidUntil] = React.useState(selected.valid_until ?? '');
  const [discount, setDiscount] = React.useState(String(selected.discount));
  const [tax, setTax] = React.useState(String(selected.tax));
  const [description, setDescription] = React.useState('');
  const [quantity, setQuantity] = React.useState('1');
  const [unit, setUnit] = React.useState('item');
  const [unitPrice, setUnitPrice] = React.useState('0');
  const [itemDiscount, setItemDiscount] = React.useState('0');
  const [editingItemId, setEditingItemId] = React.useState<string | null>(null);

  // Issuance locks the persisted database version, not unsaved browser inputs.
  // Guard against issuing a stale commercial snapshot that looks up-to-date onscreen.
  const hasUnsavedDetails = isDraft && (
    scope !== (selected.scope ?? '') ||
    timeline !== (selected.timeline ?? '') ||
    terms !== (selected.payment_terms ?? '') ||
    revisions !== (selected.revision_terms ?? '') ||
    validUntil !== (selected.valid_until ?? '') ||
    discount !== String(selected.discount) ||
    tax !== String(selected.tax)
  );
  const hasUnsubmittedItem = isDraft && (
    editingItemId !== null || description.trim() !== '' || quantity !== '1' ||
    unit !== 'item' || unitPrice !== '0' || itemDiscount !== '0'
  );
  // Older versions cannot be accepted any more, so only the newest issued one is worth sending.
  const newest = versions.filter((version) => version.status !== 'DRAFT').every((version) => version.version_number <= selected.version_number);
  const link = newest && ['ISSUED', 'SENT', 'NEGOTIATION'].includes(selected.status) && selected.public_token ? quotationLink(selected.public_token) : null;
  const phone = whatsappNumber(referencePhone);
  const chat = `https://wa.me/${phone}?text=${encodeURIComponent(`Halo ${referenceName}, ini penawaran ${quotation.quotation_number ?? ''} sebesar ${rupiah(Number(selected.total))} dari Ruang Digital. Isinya bisa dibaca dan disetujui di sini: ${link}`)}`;
  const hasUnsavedChanges = hasUnsavedDetails || hasUnsubmittedItem;

  React.useEffect(() => {
    if (!hasUnsavedChanges) return;
    return installUnsavedNavigationGuard();
  }, [hasUnsavedChanges]);

  // A fresh server response switches the selected version, so reset the editor.
  React.useEffect(() => {
    setScope(selected.scope ?? '');
    setTimeline(selected.timeline ?? '');
    setTerms(selected.payment_terms ?? '');
    setRevisions(selected.revision_terms ?? '');
    setValidUntil(selected.valid_until ?? '');
    setDiscount(String(selected.discount));
    setTax(String(selected.tax));
    setError('');
    setNotice('');
    resetItem();
  }, [selected.id, selected.scope, selected.timeline, selected.payment_terms, selected.revision_terms, selected.valid_until, selected.discount, selected.tax]);

  function run(operation: () => Promise<{ success: boolean; error?: { message: string } }>, successText: string) {
    setError(''); setNotice('');
    startTransition(async () => {
      try {
        const result = await operation();
        if (!result.success) {
          setError(result.error?.message ?? 'Operasi gagal.');
          return;
        }
        setNotice(successText);
        router.refresh();
      } catch {
        setError('Koneksi gagal. Segarkan halaman dan periksa hasil terakhir sebelum mencoba lagi.');
      }
    });
  }

  function saveVersion(event: React.FormEvent) {
    event.preventDefault();
    if (!isDraft) return;
    run(() => updateDraftQuotationVersionAction(selected.id, quotation.id, {
      scope, timeline, payment_terms: terms, revision_terms: revisions,
      valid_until: validUntil || null, discount: Number(discount), tax: Number(tax),
    }), 'Detail draft berhasil diperbarui.');
  }

  function resetItem() {
    setEditingItemId(null);
    setDescription('');
    setQuantity('1');
    setUnit('item');
    setUnitPrice('0');
    setItemDiscount('0');
  }

  function editItem(item: QuotationItemRead) {
    if (!isDraft) return;
    setEditingItemId(item.id);
    setDescription(item.description);
    setQuantity(String(item.quantity));
    setUnit(item.unit);
    setUnitPrice(String(item.unit_price));
    setItemDiscount(String(item.discount));
    setError('');
    setNotice('');
  }

  function addItem(event: React.FormEvent) {
    event.preventDefault();
    if (!isDraft) return;
    run(async () => {
      const input = {
        description,
        quantity: Number(quantity), unit,
        unit_price: Number(unitPrice), discount: Number(itemDiscount),
      };
      const result = editingItemId
        ? await updateQuotationItemAction(editingItemId, quotation.id, input)
        : await addQuotationItemAction(selected.id, quotation.id, input);
      if (result.success) resetItem();
      return result;
    }, editingItemId ? 'Item diperbarui.' : 'Item ditambahkan dan total dihitung ulang.');
  }

  async function issue() {
    if (!isDraft) return;
    if (hasUnsavedChanges) {
      setError('Ada perubahan draft atau item yang belum disimpan. Simpan perubahan atau batalkan isian sebelum menerbitkan dokumen.');
      setNotice('');
      return;
    }
    if (!(await ask({ title: 'Terbitkan penawaran ini?', description: `${quotation.is_practice ? 'Penawaran mendapat nomor uji coba.' : 'Penawaran mendapat nomor resmi.'} Setelah terbit, isi versi ini tidak bisa diubah lagi. Kalau perlu perubahan, buat versi baru.`, confirmLabel: 'Terbitkan' }))) return;
    run(() => issueQuotationVersionAction(selected.id), 'Penawaran resmi diterbitkan. Isi versi ini sekarang terkunci.');
  }

  async function togglePractice() {
    if (hasUnsavedChanges) { setError('Simpan perubahan draft dulu.'); setNotice(''); return; }
    const real = quotation.is_practice;
    if (!(await ask({ title: real ? 'Jadikan penawaran sungguhan?' : 'Tandai sebagai uji coba?', description: real ? 'Penawaran memakai nomor resmi. Invoice yang dibuat darinya ikut menjadi sungguhan.' : 'Nomor resminya dilepas. Invoice yang dibuat dari penawaran ini ikut ditandai uji coba dan keluar dari hitungan uang.', confirmLabel: real ? 'Jadikan sungguhan' : 'Tandai uji coba' }))) return;
    run(() => markQuotationPracticeAction(quotation.id, !real), real ? 'Sekarang penawaran sungguhan.' : 'Ditandai uji coba.');
  }

  async function removeQuotation() {
    if (!(await ask({ title: `Hapus ${quotation.quotation_number || 'draft penawaran'} selamanya?`, description: `Penawaran untuk ${referenceName} hilang bersama semua versinya, tautannya mati, dan tidak bisa dikembalikan.`, confirmLabel: 'Hapus selamanya', variant: 'danger' }))) return;
    setError(''); setNotice('');
    startTransition(async () => {
      try {
        const result = await deleteQuotationAction(quotation.id);
        if (!result.success) { setError(result.error.message); return; }
        router.push('/sales/quotations');
        router.refresh();
      } catch {
        setError('Koneksi gagal. Segarkan halaman dan periksa hasil terakhir sebelum mencoba lagi.');
      }
    });
  }

  // Paper shows the saved version, so unsaved inputs must be saved first.
  function printDocument() {
    if (hasUnsavedChanges) {
      setError('Ada perubahan yang belum disimpan. Simpan dulu supaya ikut tercetak.');
      setNotice('');
      return;
    }
    const pageTitle = document.title;
    document.title = `Penawaran ${quotation.quotation_number || 'Draft'} V${selected.version_number}`;
    window.addEventListener('afterprint', () => { document.title = pageTitle; }, { once: true });
    window.print();
  }

  async function createVersion() {
    if (!(await ask({ title: 'Buat versi baru?', description: `Isinya disalin dari versi ini menjadi draft baru. Versi lama tetap tersimpan.${hasUnsavedChanges ? ' Perubahan yang belum disimpan tidak ikut tersalin.' : ''}`, confirmLabel: 'Buat versi baru' }))) return;
    setError(''); setNotice('');
    startTransition(async () => {
      try {
        const result = await createNewQuotationVersionAction(quotation.id, selected.id);
        if (!result.success) { setError(result.error.message); return; }
        router.push(`/sales/quotations/${quotation.id}?version=${result.data.id}`);
        router.refresh();
      } catch {
        setError('Tidak dapat membuat versi baru. Periksa jaringan kemudian segarkan halaman.');
      }
    });
  }

  return (
    <>
    {dialog}
    <QuotationPrintDocument quotation={quotation} selected={selected} items={items} referenceName={referenceName} business={business} />
    <div className="space-y-6 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" href="/sales/quotations">
          <ArrowLeft className="size-4" aria-hidden="true" /> Kembali ke penawaran
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={pending} onClick={togglePractice}><FlaskConical aria-hidden="true" />{quotation.is_practice ? 'Jadikan sungguhan' : 'Tandai uji coba'}</Button>
          {(quotation.is_practice || versions.every((version) => version.status !== 'ACCEPTED')) && <Button variant="outline" className="text-danger" disabled={pending} onClick={removeQuotation}><Trash2 aria-hidden="true" />Hapus</Button>}
          <Button variant="outline" disabled={pending} onClick={createVersion}><CopyPlus aria-hidden="true" />Versi baru</Button>
          <Button variant="outline" onClick={printDocument}><Printer aria-hidden="true" />
            {isDraft ? 'Cetak pratinjau draft' : 'Cetak / Simpan PDF'}
          </Button>
          {link && <Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(link); setError(''); setNotice('Tautan penawaran disalin.'); } catch { setError(`Tautan belum bisa disalin otomatis. Salin sendiri: ${link}`); } }}><Link2 aria-hidden="true" />Salin tautan</Button>}
          {link && <Button asChild><a href={chat} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />Kirim lewat WhatsApp</a></Button>}
          {isDraft && <Button disabled={pending} onClick={issue}><Send aria-hidden="true" />{pending ? 'Memproses...' : 'Terbitkan'}</Button>}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-surface p-5 sm:p-6 print:border-0 print:p-0">
        <div className="flex flex-wrap justify-between gap-3 border-b border-border pb-4">
          <div>
            <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
              {quotation.quotation_number || 'Penawaran baru'} {quotation.is_practice && <PracticeBadge />}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">Versi {selected.version_number}, {quotationStatus(selected.status).toLowerCase()}, dibuat {shortDate(selected.created_at)}</p>
            <p className="mt-2 text-sm text-foreground">Ditujukan kepada: <strong>{referenceName}</strong></p>
            {selected.accepted_at && <p className="mt-2 text-sm font-semibold text-success">Disetujui oleh {selected.accepted_name} pada {shortDate(selected.accepted_at)}. Langkah berikutnya: buat invoice, lalu proyeknya.</p>}
            {link && !phone && <p className="mt-2 text-sm text-muted-foreground">Nomor WhatsApp penerima belum diisi, jadi pilih kontaknya sendiri setelah WhatsApp terbuka.</p>}
            {isDraft && <p className="mt-2 text-sm font-semibold text-warning">Masih draft. Terbitkan dulu sebelum dikirim ke klien.</p>}
          </div>
          <div className="self-start rounded-md border border-border px-4 py-3 text-sm">
            <p className="text-muted-foreground">Nilai penawaran</p>
            <p className="mt-1 text-xl font-bold text-foreground">{idr(selected.total)}</p>
          </div>
        </div>

        {(error || notice) && <div role={error ? 'alert' : 'status'} className={`mt-4 rounded-md border p-3 text-sm ${error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{error || notice}</div>}

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(220px,0.8fr)]">
          <div className="min-w-0 space-y-5">
            <form onSubmit={saveVersion} className="space-y-4 rounded-lg border border-border p-4 print:border-0 print:p-0">
              <h2 className="font-semibold text-foreground">Syarat dan ruang lingkup</h2>
              <label className="block text-sm text-muted-foreground">Ruang lingkup
                <textarea rows={3} value={scope} onChange={(e) => setScope(e.target.value)} disabled={!isDraft || pending} className={fieldStyle}/>
              </label>
              <label className="block text-sm text-muted-foreground">Timeline
                <textarea rows={2} value={timeline} onChange={(e) => setTimeline(e.target.value)} disabled={!isDraft || pending} className={fieldStyle}/>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm text-muted-foreground">Syarat pembayaran
                  <textarea rows={3} value={terms} onChange={(e) => setTerms(e.target.value)} disabled={!isDraft || pending} className={fieldStyle}/>
                </label>
                <div className="text-sm text-muted-foreground">
                  <label className="block">Revisi dan ketentuan lain
                    <textarea rows={3} value={revisions} onChange={(e) => setRevisions(e.target.value)} disabled={!isDraft || pending} className={fieldStyle}/>
                  </label>
                  {isDraft && !revisions.includes(STANDARD_TERMS) && <button type="button" disabled={pending} onClick={() => setRevisions((now) => [now.trim(), STANDARD_TERMS].filter(Boolean).join('\n'))} className="mt-1 min-h-11 font-semibold text-foreground underline underline-offset-4 print:hidden">Tambahkan ketentuan standar</button>}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-sm text-muted-foreground">Berlaku sampai
                  <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} disabled={!isDraft || pending} className={fieldStyle}/>
                </label>
                <label className="text-sm text-muted-foreground">Diskon dokumen (Rp)
                  <MoneyInput required value={discount} onChange={setDiscount} disabled={!isDraft || pending} className={fieldStyle}/>
                </label>
                <label className="text-sm text-muted-foreground">Pajak nominal (Rp)
                  <MoneyInput required value={tax} onChange={setTax} disabled={!isDraft || pending} className={fieldStyle}/>
                </label>
              </div>
              {isDraft ? <Button type="submit" disabled={pending} className="print:hidden">Simpan detail draft</Button> :
                <p className="text-sm text-muted-foreground print:hidden">Versi sudah terkunci. Buat versi baru untuk mengubah isi komersial.</p>}
            </form>

            <section className="space-y-3 rounded-lg border border-border p-4 print:border-0 print:p-0">
              <h2 className="font-semibold text-foreground">Rincian item</h2>
              {items.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada item pada versi ini.</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-3">Deskripsi</th><th className="py-2 pr-3 text-right">Qty</th><th className="py-2 pr-3 text-right">Harga</th><th className="py-2 pr-3 text-right">Diskon</th><th className="py-2 text-right">Total</th>{isDraft && <th className="py-2 text-right print:hidden">Aksi</th>}
                  </tr></thead><tbody>{items.map((item) => <tr key={item.id} className="border-b border-border/70">
                    <td className="min-w-[180px] py-3 pr-3 text-foreground">{item.description}</td>
                    <td className="py-3 pr-3 text-right">{item.quantity} {item.unit}</td>
                    <td className="py-3 pr-3 text-right">{idr(item.unit_price)}</td>
                    <td className="py-3 pr-3 text-right">{idr(item.discount)}</td>
                    <td className="py-3 text-right font-medium text-foreground">{idr(item.total)}</td>
                    {isDraft && <td className="py-3 text-right print:hidden"><div className="flex items-center justify-end gap-3">
                    <button type="button" disabled={pending} className="inline-flex items-center gap-1 text-sm text-accent-text hover:underline disabled:opacity-50" onClick={() => editItem(item)}><Pencil className="size-3.5" aria-hidden="true" />Ubah</button>
                    <button type="button" disabled={pending}
                      className="inline-flex items-center gap-1 text-sm text-danger hover:underline disabled:opacity-50" onClick={async () => {
                        if (await ask({ title: 'Hapus item ini?', description: item.description, confirmLabel: 'Hapus', variant: 'danger' })) run(() => deleteQuotationItemAction(item.id, quotation.id), 'Item dihapus.');
                      }}><Trash2 className="size-3.5" aria-hidden="true" />Hapus</button></div></td>}
                  </tr>)}</tbody></table>
                </div>
              )}
              {isDraft && <form id="item-editor" onSubmit={addItem} className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2 print:hidden">
                {editingItemId && <p className="sm:col-span-2 text-sm font-semibold text-accent-text">Mengubah item terpilih</p>}
                {catalog.length > 0 && <label className="text-sm text-muted-foreground sm:col-span-2">Isi dari daftar layanan (boleh dilewati)
                  <select value="" onChange={(e) => {
                    const choice = catalog.find((entry) => entry.id === e.target.value);
                    if (choice) { setDescription(choice.description); setUnit('paket'); setUnitPrice(String(choice.price)); }
                  }} className={fieldStyle}>
                    <option value="">Pilih layanan atau paket</option>
                    {[...new Set(catalog.map((entry) => entry.group))].map((group) => <optgroup key={group} label={group}>{catalog.filter((entry) => entry.group === group).map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}</optgroup>)}
                  </select></label>}
                <label className="text-sm text-muted-foreground sm:col-span-2">Deskripsi item
                  <input required maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} className={fieldStyle}/></label>
                <label className="text-sm text-muted-foreground">Kuantitas
                  <input required type="number" min="0.01" step="0.01" value={quantity} onChange={(e) => setQuantity(e.target.value)} className={fieldStyle}/></label>
                <label className="text-sm text-muted-foreground">Satuan
                  <input required value={unit} onChange={(e) => setUnit(e.target.value)} className={fieldStyle}/></label>
                <label className="text-sm text-muted-foreground">Harga satuan (Rp)
                  <MoneyInput required value={unitPrice} onChange={setUnitPrice} className={fieldStyle}/></label>
                <label className="text-sm text-muted-foreground">Diskon item (Rp)
                  <MoneyInput required value={itemDiscount} onChange={setItemDiscount} className={fieldStyle}/></label>
                <div className="flex flex-wrap gap-2 sm:col-span-2"><Button type="submit" disabled={pending}>{editingItemId ? 'Simpan perubahan item' : 'Tambah item'}</Button>
                  {editingItemId && <Button type="button" variant="outline" disabled={pending} onClick={resetItem}>Batal ubah</Button>}</div>
              </form>}
            </section>
          </div>

          <aside className="space-y-4">
            <div className="rounded-lg border border-border p-4">
              <h2 className="mb-3 font-semibold text-foreground">Ringkasan nominal</h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{idr(selected.subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Diskon dokumen</dt><dd>−{idr(selected.discount)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Pajak</dt><dd>+{idr(selected.tax)}</dd></div>
                <div className="flex justify-between border-t border-border pt-3 font-bold"><dt>Total</dt><dd>{idr(selected.total)}</dd></div>
              </dl>
              <p className="mt-3 text-xs text-muted-foreground print:hidden">Dihitung otomatis dari item yang tersimpan.</p>
            </div>
            {['ISSUED', 'SENT', 'NEGOTIATION', 'ACCEPTED'].includes(selected.status) && (quotation.client_id
              ? <><BillQuotation key={selected.id} versionId={selected.id} total={Number(selected.total)} /><Button asChild variant="outline" className="w-full print:hidden"><Link href={`/projects/new?penawaran=${selected.id}`}><FolderKanban aria-hidden="true" />Buat proyek</Link></Button></>
              : <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">Penawaran ini masih untuk lead. Untuk menagih, buat penawaran atas nama klien.</p>)}
            <div className="rounded-lg border border-border p-4 print:hidden">
              <h2 className="mb-3 font-semibold text-foreground">Riwayat versi</h2>
              <ol className="space-y-2">{versions.map((version) =>
                <li key={version.id}><Link
                  href={`/sales/quotations/${quotation.id}?version=${version.id}`}
                  aria-current={selected.id === version.id ? 'page' : undefined}
                  className={`flex justify-between rounded-md border p-3 text-sm ${selected.id === version.id ? 'border-primary bg-primary/5' : 'border-border hover:bg-background'}`}>
                  <span className="font-medium">Versi {version.version_number}, {quotationStatus(version.status).toLowerCase()}</span>
                  <span className="text-muted-foreground">{idr(version.total)}</span>
                </Link></li>)}</ol>
              <p className="mt-3 text-xs text-muted-foreground">Penerbitan tidak menghapus atau menimpa versi sebelumnya.</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
    </>
  );
}
