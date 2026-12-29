'use client';

import { useRef, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Copy, ExternalLink, Eye, EyeOff, KeyRound, Lock, LockOpen, MessageCircle, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { BOX_FILE_BYTES, BOX_KINDS, nextBoxCode, openParcel, readBoxFile, priceBook, TEMPLATE_CODES, templatesPrice, type BoxKind, type PriceRow } from '@ruang-digital/business';
import type { CrmResult } from '@ruang-digital/types';
import { Button } from '@ruang-digital/ui/components/button';
import { useConfirm } from '@/components/crm/useConfirm';
import { MoneyInput } from '@/components/form/MoneyInput';
import { closeBoxKeyAction, createBoxKeyAction, deleteBoxItemAction, publishBoxItemAction, putBoxFileAction, saveBoxItemAction } from '@/lib/boxqu/actions';
import { removeBoxFile, uploadBoxFile } from '@/lib/boxqu/file';
import type { BoxItem, BoxItemInput, BoxKey } from '@/lib/boxqu/service';
import { rupiah, shortDate } from '@/lib/finance/format';
import { removePicture, uploadPicture } from '@/lib/portfolio/image';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
const panel = 'rounded-lg border border-border bg-surface p-4 sm:p-5';
const kindName = (id: string) => BOX_KINDS.find((kind) => kind.id === id)?.name ?? id;
const weight = (bytes: number) => (bytes > 1_000_000 ? `${(bytes / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`);
/** W-5 before W-10. */
const byCode = (a: { code: string }, b: { code: string }) => a.code.localeCompare(b.code, 'id', { numeric: true });

export function BoxClient({ items, keys, prices, siteUrl, pictureUrl }: { items: BoxItem[]; keys: BoxKey[]; prices: PriceRow[]; siteUrl: string; pictureUrl: string }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [making, setMaking] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [progress, setProgress] = useState('');
  const [copied, setCopied] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<BoxKind>('TEMPLATE');
  const busy = pending || progress !== '';
  const stocked = items.filter((item) => item.file_path).sort(byCode);
  const missing = TEMPLATE_CODES.filter((code) => !stocked.some((item) => item.code === code)).sort((a, b) => byCode({ code: a }, { code: b }));
  const total = items.reduce((sum, item) => sum + (item.file_size ?? 0), 0);

  function run<T>(work: () => Promise<CrmResult<T>>, success: string, after?: () => void) {
    setMessage(null);
    start(async () => {
      try { const result = await work(); setMessage({ error: !result.success, text: result.success ? success : result.error.message }); if (result.success) { after?.(); router.refresh(); } }
      catch { setMessage({ error: true, text: 'Belum terkirim. Periksa koneksi, lalu coba lagi.' }); }
    });
  }

  async function fill(picked: File[]) {
    setMessage(null);
    setProgress('Membuka berkas...');
    const files = (await Promise.all(picked.map((file) => openParcel(file).catch(() => [file])))).flat();
    const taken = items.map((item) => item.code), problems: string[] = [];
    let done = 0;
    for (const [index, file] of files.entries()) {
      setProgress(`Mengunggah ${index + 1} dari ${files.length}: ${file.name}`);
      const known = readBoxFile(file.name, kind, taken);
      if (!known) { problems.push(`${file.name}: namanya tidak punya akhiran.`); continue; }
      if (file.size === 0 || file.size > BOX_FILE_BYTES) { problems.push(`${file.name}: kosong atau lebih dari 50 MB.`); continue; }
      try {
        const path = await uploadBoxFile(file, known.extension);
        const result = await putBoxFileAction({ code: known.code, kind: known.kind, title: known.title, path, name: file.name, size: file.size });
        if (!result.success) { problems.push(`${file.name}: ${result.error.message}`); await removeBoxFile(path); continue; }
        if (result.data.replaced) await removeBoxFile(result.data.replaced);
        taken.push(known.code); done += 1;
      } catch { problems.push(`${file.name}: belum terkirim. Periksa koneksi.`); }
    }
    setProgress('');
    setMessage({ error: problems.length > 0, text: [done > 0 && `${done} berkas masuk gudang.`, ...problems].filter(Boolean).join(' ') });
    router.refresh();
  }

  const address = (key: { token: string }) => `${siteUrl}/boxqu#${key.token}`;
  async function copy(text: string) { try { await navigator.clipboard.writeText(text); setCopied(text); setTimeout(() => setCopied(''), 2500); } catch { setMessage({ error: true, text: `Belum tersalin. Salin sendiri: ${text}` }); } }
  const send = (key: { holder: string; token: string }) => `https://wa.me/?text=${encodeURIComponent(`Halo ${key.holder}, terima kasih sudah membeli karya Ruang Digital.\n\nBuka tautan ini untuk mengunduh berkasmu:\n${address(key)}\n\nKuncinya: ${key.token}\nSimpan baik-baik, dan jangan bagikan ke orang lain.`)}`;
  const share = (key: { holder: string; token: string }) => <>
    <Button size="sm" variant="outline" onClick={() => void copy(address(key))}>{copied === address(key) ? <><Check aria-hidden="true" />Tersalin</> : <><Copy aria-hidden="true" />Salin tautan</>}</Button>
    <Button asChild size="sm" variant="outline"><a href={send(key)} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />Kirim lewat WhatsApp</a></Button>
  </>;

  async function close(key: BoxKey) {
    if (key.is_closed || (await ask({ title: `Tutup kunci ${key.holder}?`, description: 'Berkasnya tidak bisa diunduh lagi dengan kunci ini. Kamu bisa membukanya kembali kapan saja.', confirmLabel: 'Tutup kunci' }))) run(() => closeBoxKeyAction(key.id, !key.is_closed), key.is_closed ? 'Kunci dibuka lagi.' : 'Kunci ditutup.');
  }
  async function publish(item: BoxItem) {
    if (!item.is_published && item.file_path && !item.price && !(await ask({ title: `Bagikan ${item.title} gratis?`, description: 'Harganya kosong, jadi siapa saja bisa mengunduh berkasnya. Kalau ini dijual, batalkan dan isi harganya dulu.', confirmLabel: 'Ya, gratis' }))) return;
    run(() => publishBoxItemAction(item.id, !item.is_published), item.is_published ? 'Disembunyikan dari situs.' : 'Tampil di BoxQu paling lama 5 menit lagi.');
  }
  async function remove(item: BoxItem) {
    if (await ask({ title: `Hapus ${item.title} dari gudang?`, description: 'Berkasnya ikut terhapus selamanya, dan pembelinya tidak bisa mengunduhnya lagi.', confirmLabel: 'Hapus', variant: 'danger' })) run(() => deleteBoxItemAction(item.id), 'Sudah dihapus.', () => { if (item.file_path) void removeBoxFile(item.file_path); if (item.picture_path) void removePicture(item.picture_path); });
  }
  function save(item: BoxItem | null, input: BoxItemInput, picture: File | null) {
    run(async () => {
      const path = picture ? await uploadPicture(picture) : input.picture_path;
      const result = await saveBoxItemAction(item?.id ?? null, { ...input, picture_path: path });
      const unused = result.success ? item?.picture_path !== path && item?.picture_path : picture && path;
      if (unused) await removePicture(unused);
      return result;
    }, 'Tersimpan.', () => setEditing(null));
  }

  return (
    <div className="space-y-6">
      {dialog}
      <Button asChild variant="outline"><a href={`${siteUrl}/boxqu`} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Lihat BoxQu di situs</a></Button>
      {progress && <p role="status" className="rounded-md border border-border bg-muted p-3 text-sm text-foreground">{progress}</p>}
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}

      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold text-foreground">Kunci pembeli</h2>{!making && stocked.length > 0 && <Button size="sm" disabled={busy} onClick={() => setMaking(true)}><KeyRound aria-hidden="true" />Buat kunci</Button>}</div>
        {stocked.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Isi dulu gudangnya di bawah. Setelah itu kamu bisa membuat kunci untuk pembeli.</p>}
        {making && <KeyForm items={stocked} prices={prices} pending={busy} onCancel={() => setMaking(false)} onSave={(holder, codes, all, price) => run(() => createBoxKeyAction(holder, codes, all, price), `Kunci untuk ${holder} jadi. Kirim lewat WhatsApp atau salin tautannya di bawah.`, () => setMaking(false))} />}
        {keys.length > 0 ? <ul className="mt-2 divide-y divide-border/70">{keys.map((key) => (
          <li key={key.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1 basis-64 text-sm">
              <p className="font-medium text-foreground"><span translate="no">{key.holder}</span></p>
              <p className="mt-1 text-muted-foreground"><span>{key.all_templates ? 'Semua template' : key.codes.length > 6 ? `${key.codes.length} karya` : [...key.codes].sort((a, b) => byCode({ code: a }, { code: b })).join(', ')}</span></p>
              <p className="mt-1 text-muted-foreground"><span>{key.is_closed ? 'Ditutup' : key.downloads > 0 ? `${key.downloads} kali diunduh, terakhir ${shortDate(key.last_used_at!)}` : `Dibuat ${shortDate(key.created_at)}, belum dipakai`}</span></p>
            </div>
            <div className="flex flex-wrap gap-2">{!key.is_closed && share(key)}<Button size="sm" variant="ghost" disabled={busy} onClick={() => void close(key)}>{key.is_closed ? <><LockOpen aria-hidden="true" />Buka lagi</> : <><Lock aria-hidden="true" />Tutup</>}</Button></div>
          </li>
        ))}</ul> : stocked.length > 0 && !making && <p className="mt-2 text-sm text-muted-foreground">Belum ada kunci. Buat satu setelah pembayaran masuk.</p>}
      </section>

      <section className={panel}>
        <h2 className="font-semibold text-foreground">Isi gudang</h2>
        <p className="mt-1 text-sm text-muted-foreground">{items.length > 0 ? `${items.length} karya, ${weight(total)} dari 1 GB jatah gratis.` : 'Masih kosong. Pilih berkasnya sekaligus, namanya dibaca sendiri, misalnya W-5 Rumah Makan.zip. Zip yang berisi banyak zip dibuka sendiri.'}</p>
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="text-sm text-foreground">Jenis berkas<select className={field} value={kind} onChange={(event) => setKind(event.target.value as BoxKind)}>{BOX_KINDS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <Button disabled={busy} onClick={() => picker.current?.click()}><Upload aria-hidden="true" />Masukkan berkas</Button>
          <input ref={picker} type="file" multiple className="sr-only" tabIndex={-1} aria-label="Pilih berkas untuk gudang" onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ''; if (files.length) void fill(files); }} />
          {editing !== 'new' && <Button variant="outline" disabled={busy} onClick={() => setEditing('new')}><Plus aria-hidden="true" />Tambah tanpa berkas</Button>}
        </div>
        {missing.length > 0 && <p className="mt-3 text-sm text-warning">{`Template yang belum ada berkasnya: ${missing.join(', ')}.`}</p>}
        {editing === 'new' && <ItemForm code={nextBoxCode(kind, items.map((item) => item.code))} kind={kind} pending={busy} onCancel={() => setEditing(null)} onSave={(input, picture) => save(null, input, picture)} />}
        <ul className="mt-3 divide-y divide-border/70">{[...items].sort(byCode).map((item) => editing === item.id ? <li key={item.id}><ItemForm item={item} code={item.code} kind={item.kind} pending={busy} onCancel={() => setEditing(null)} onSave={(input, picture) => save(item, input, picture)} /></li> : (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 flex-1 basis-64 items-center gap-3 text-sm">
              {item.picture_path && <img src={pictureUrl + item.picture_path} alt="" className="h-12 w-16 rounded object-cover object-top" loading="lazy" />}
              <div className="min-w-0"><p className="font-medium text-foreground"><span translate="no">{`${item.code} ${item.title}`}</span></p>
                <p className="mt-1 text-muted-foreground"><span>{kindName(item.kind)}</span>, <span>{item.file_size ? weight(item.file_size) : 'belum ada berkas'}</span>{!TEMPLATE_CODES.includes(item.code) && <>, <span>{item.price ? rupiah(item.price) : 'gratis'}</span>, <span className={item.is_published ? 'text-success' : ''}>{item.is_published ? 'tampil di situs' : 'belum tampil'}</span></>}</p></div>
            </div>
            <div className="flex flex-wrap gap-2">
              {!TEMPLATE_CODES.includes(item.code) && <><Button size="sm" variant={item.is_published ? 'outline' : 'default'} disabled={busy} onClick={() => void publish(item)}>{item.is_published ? <><EyeOff aria-hidden="true" />Sembunyikan</> : <><Eye aria-hidden="true" />Tampilkan</>}</Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => setEditing(item.id)}><Pencil aria-hidden="true" />Ubah</Button></>}
              <Button size="sm" variant="ghost" className="text-danger" disabled={busy} onClick={() => void remove(item)} aria-label={`Hapus ${item.title}`}><Trash2 aria-hidden="true" /></Button>
            </div>
          </li>
        ))}</ul>
      </section>
    </div>
  );
}

function KeyForm({ items, prices, pending, onSave, onCancel }: { items: BoxItem[]; prices: PriceRow[]; pending: boolean; onSave: (holder: string, codes: string[], all: boolean, price: number) => void; onCancel: () => void }) {
  const [holder, setHolder] = useState('');
  const [codes, setCodes] = useState<string[]>([]);
  const [all, setAll] = useState(false);
  const [paid, setPaid] = useState<string | null>(null);
  const chosen = items.filter((item) => (all && item.kind === 'TEMPLATE') || codes.includes(item.code));
  const templates = all ? TEMPLATE_CODES : chosen.filter((item) => item.kind === 'TEMPLATE').map((item) => item.code);
  const price = templatesPrice(templates, priceBook(prices)) + chosen.reduce((sum, item) => sum + (item.kind === 'TEMPLATE' ? 0 : item.price ?? 0), 0);
  return (
    <form className="mt-4 space-y-4 rounded-md bg-muted p-4" onSubmit={(event) => { event.preventDefault(); onSave(holder.trim(), codes, all, Number(paid ?? price) || 0); }}>
      <label className="block max-w-md text-sm text-foreground">Nama pembeli<input className={field} value={holder} maxLength={80} required minLength={2} onChange={(event) => setHolder(event.target.value)} /></label>
      <fieldset className="text-sm text-foreground"><legend className="font-medium">Yang dibeli</legend>
        <label className="mt-2 flex items-center gap-2"><input type="checkbox" className="size-4" checked={all} onChange={(event) => setAll(event.target.checked)} />Semua template, juga yang ditambah nanti</label>
        <div className="mt-2 grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">{items.filter((item) => !all || item.kind !== 'TEMPLATE').map((item) => <label key={item.id} className="flex items-center gap-2"><input type="checkbox" className="size-4" checked={codes.includes(item.code)} onChange={(event) => setCodes(event.target.checked ? [...codes, item.code] : codes.filter((code) => code !== item.code))} /><span translate="no">{`${item.code} ${item.title}`}</span></label>)}</div>
      </fieldset>
      <label className="block max-w-xs text-sm text-foreground">Uang yang diterima<MoneyInput className={field} value={paid ?? String(price)} onChange={setPaid} inputMode="numeric" /><span className="mt-1 block text-muted-foreground">Dicatat di Arus kas. Isi 0 kalau sudah kamu catat sendiri.</span></label>
      <div className="flex gap-2"><Button type="submit" disabled={pending || (!all && codes.length === 0)}>{pending ? 'Menyimpan...' : 'Buat kunci'}</Button><Button type="button" variant="ghost" onClick={onCancel}>Batal</Button></div>
    </form>
  );
}

function ItemForm({ item, code, kind, pending, onSave, onCancel }: { item?: BoxItem; code: string; kind: BoxKind; pending: boolean; onSave: (input: BoxItemInput, picture: File | null) => void; onCancel: () => void }) {
  const [picture, setPicture] = useState<File | null>(null);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget), text = (name: string) => String(data.get(name) ?? '').trim();
    onSave({ code: text('code'), kind: text('kind'), title: text('title'), summary: text('summary') || null, link: text('link') || null, price: Number(text('price')) || null, picture_path: item?.picture_path ?? null }, picture);
  }
  return (
    <form className="my-3 grid gap-4 rounded-md bg-muted p-4 text-sm text-foreground sm:grid-cols-2" onSubmit={submit}>
      <label>Nama<input name="title" className={field} defaultValue={item?.title} required minLength={2} maxLength={80} /></label>
      <div className="grid grid-cols-2 gap-3"><label>Kode<input name="code" className={field} defaultValue={code} required maxLength={12} /></label><label>Jenis<select name="kind" className={field} defaultValue={kind}>{BOX_KINDS.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label></div>
      <label>Keterangan singkat<input name="summary" className={field} defaultValue={item?.summary ?? ''} maxLength={160} /></label>
      <label>Harga<MoneyInput name="price" className={field} defaultValue={item?.price ?? ''} inputMode="numeric" placeholder="Kosongkan kalau gratis" /></label>
      <label>Tautan<input name="link" className={field} defaultValue={item?.link ?? ''} placeholder="https://" maxLength={400} /><span className="mt-1 block text-muted-foreground">Dibuka saat kartunya diklik, misalnya halaman produk di Lynk.id.</span></label>
      <label>Gambar<input type="file" accept="image/*" className={field} onChange={(event) => setPicture(event.target.files?.[0] ?? null)} /></label>
      <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan'}</Button><Button type="button" variant="ghost" onClick={onCancel}>Batal</Button></div>
    </form>
  );
}
