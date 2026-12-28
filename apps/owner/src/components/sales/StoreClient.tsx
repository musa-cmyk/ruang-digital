'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { promoState } from '@ruang-digital/business';
import type { CrmResult, StoreAudience } from '@ruang-digital/types';
import { Button } from '@ruang-digital/ui/components/button';
import { COVER_ARTS, COVER_COLORS, ProductCover, type CoverArt, type CoverColor } from '@ruang-digital/ui/components/product-cover';
import { useConfirm } from '@/components/crm/useConfirm';
import { MoneyInput } from '@/components/form/MoneyInput';
import { rupiah, shortDate } from '@/lib/finance/format';
import { removePicture, uploadPicture } from '@/lib/portfolio/image';
import { deleteStoreProductAction, publishStoreProductAction, saveStoreProductAction } from '@/lib/store/actions';
import type { StoreProduct, StoreProductInput } from '@/lib/store/service';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
const AUDIENCE: Record<StoreAudience, string> = { sekolah: 'Sekolah', usaha: 'Usaha', umum: 'Umum' };

export function StoreClient({ products, today, siteUrl }: { products: StoreProduct[]; today: string; siteUrl: string }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<StoreProduct | 'new' | null>(null);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);

  function run(work: () => Promise<CrmResult<null>>, success: string, after?: () => void) {
    setMessage(null);
    start(async () => {
      try {
        const result = await work();
        setMessage({ error: !result.success, text: result.success ? success : result.error.message });
        if (result.success) { after?.(); router.refresh(); }
      } catch { setMessage({ error: true, text: 'Gambar atau data belum terkirim. Periksa koneksi, lalu coba lagi.' }); }
    });
  }

  function save(input: StoreProductInput, picture: File | null, cover: File | null) {
    const current = editing && editing !== 'new' ? editing : null;
    run(async () => {
      const imagePath = picture ? await uploadPicture(picture) : input.image_path;
      const coverPath = cover ? await uploadPicture(cover) : input.cover_path;
      const result = await saveStoreProductAction(current?.id ?? null, { ...input, image_path: imagePath, cover_path: coverPath });
      const unused = result.success ? [current?.image_path !== imagePath && current?.image_path, current?.cover_path !== coverPath && current?.cover_path] : [picture && imagePath, cover && coverPath];
      for (const path of unused) if (path && !path.startsWith('produk/')) await removePicture(path);
      return result;
    }, current?.is_published ? 'Tersimpan. Situs ikut berubah dalam beberapa menit.' : 'Tersimpan, tapi belum tampil di situs. Klik Tampilkan di situs kalau sudah siap.', () => setEditing(null));
  }

  async function publish(product: StoreProduct) {
    if (!product.is_published && !(await ask({ title: `Tampilkan ${product.name} di etalase?`, description: product.buy_url ? 'Semua orang bisa melihat dan membelinya lewat Lynk.id. Pastikan harga di Lynk.id sama.' : 'Tautan Lynk.id belum diisi, jadi produknya tampil dengan tulisan Segera dijual dan belum bisa dibeli.', confirmLabel: 'Tampilkan' }))) return;
    run(() => publishStoreProductAction(product.id, !product.is_published), product.is_published ? 'Disembunyikan. Produk hilang dari situs dalam beberapa menit.' : 'Ditampilkan. Produk muncul di situs paling lama 5 menit lagi.');
  }

  async function remove(product: StoreProduct) {
    if (!(await ask({ title: 'Hapus produk ini?', description: `${product.name}. Di Lynk.id produknya tetap ada sampai kamu hapus di sana.`, confirmLabel: 'Hapus', variant: 'danger' }))) return;
    run(() => deleteStoreProductAction(product.id), 'Produk dihapus.', () => { for (const path of [product.image_path, product.cover_path]) if (path && !path.startsWith('produk/')) void removePicture(path); });
  }

  return (
    <div className="space-y-6">
      {dialog}
      <div className="flex flex-wrap gap-2">
        {editing !== 'new' && <Button disabled={pending} onClick={() => { setMessage(null); setEditing('new'); }}><Plus aria-hidden="true" />Tambah produk</Button>}
        <Button asChild variant="outline"><a href={`${siteUrl}/etalase`} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Lihat di situs</a></Button>
      </div>
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}
      {editing === 'new' && <ProductForm pending={pending} onSave={save} onCancel={() => setEditing(null)} />}
      {products.length === 0 && !editing && <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Belum ada produk. Tambahkan satu, isi harganya, lalu tempel tautan produknya dari Lynk.id.</p>}
      <ul className="space-y-4">
        {products.map((product) => editing && editing !== 'new' && editing.id === product.id ? <li key={product.id}><ProductForm product={product} pending={pending} onSave={save} onCancel={() => setEditing(null)} /></li> : (
          <li key={product.id} className="flex flex-wrap gap-5 rounded-lg border border-border bg-surface p-4 sm:flex-nowrap sm:p-5">
            <div className="w-28 shrink-0"><ProductCover name={product.name} art={product.cover_art} color={product.cover_color} picture={product.cover_url} /></div>
            <div className="min-w-0 flex-1 basis-64 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1"><h2 className="font-semibold text-foreground">{product.name}</h2><span className={`text-sm font-medium ${product.is_published ? 'text-success' : 'text-muted-foreground'}`}>{product.is_published ? 'Tampil di situs' : 'Belum tampil'}</span></div>
              <p className="text-sm text-foreground">{product.tagline}</p>
              <Price product={product} today={today} />
              {!product.buy_url && <p className="text-sm text-warning">Tautan Lynk.id belum diisi. Di situs tertulis Segera dijual.</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button size="sm" variant={product.is_published ? 'outline' : 'default'} disabled={pending} onClick={() => publish(product)}>{product.is_published ? <><EyeOff aria-hidden="true" />Sembunyikan</> : <><Eye aria-hidden="true" />Tampilkan di situs</>}</Button>
                <Button size="sm" variant="outline" disabled={pending} onClick={() => { setMessage(null); setEditing(product); }}><Pencil aria-hidden="true" />Ubah harga, promo, dan isi</Button>
                {product.is_published && <Button asChild size="sm" variant="outline"><a href={`${siteUrl}/etalase/${product.slug}`} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Halamannya</a></Button>}
                <Button size="sm" variant="ghost" className="text-danger" disabled={pending} onClick={() => remove(product)}><Trash2 aria-hidden="true" />Hapus</Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Price({ product, today }: { product: StoreProduct; today: string }) {
  const state = promoState(product, today);
  if (state === 'NONE') return <p className="font-semibold tabular-nums text-foreground">{rupiah(product.price)}</p>;
  const promo = rupiah(product.promo_price!);
  return (
    <div className="text-sm tabular-nums">
      <p className="font-semibold text-foreground">{state === 'RUNNING' ? <><span className="mr-2 font-normal text-muted-foreground line-through">{rupiah(product.price)}</span>{promo}</> : rupiah(product.price)}</p>
      <p className={state === 'RUNNING' ? 'text-success' : 'text-muted-foreground'}>{state === 'RUNNING' ? `Promo berjalan ${product.promo_until ? `sampai ${shortDate(product.promo_until)}` : 'terus sampai kamu lepas'}. Samakan harganya di Lynk.id.` : state === 'SCHEDULED' ? `Promo ${promo} mulai ${shortDate(product.promo_from!)}.` : `Promo ${promo} sudah berakhir ${shortDate(product.promo_until!)}. Pastikan harga di Lynk.id sudah kembali.`}</p>
    </div>
  );
}

function ProductForm({ product, pending, onSave, onCancel }: { product?: StoreProduct; pending: boolean; onSave: (input: StoreProductInput, picture: File | null, cover: File | null) => void; onCancel: () => void }) {
  const [name, setName] = useState(product?.name ?? '');
  const [art, setArt] = useState<CoverArt>(product?.cover_art ?? 'buku');
  const [color, setColor] = useState<CoverColor>(product?.cover_color ?? 'hijau');
  const [promo, setPromo] = useState(!!product && product.promo_price !== null);
  const [picture, setPicture] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [drawn, setDrawn] = useState(!product?.cover_path);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? '').trim();
    onSave({
      name: name.trim(), tagline: text('tagline'), audience: text('audience') as StoreAudience, cover_art: art, cover_color: color,
      cover_path: drawn ? null : product?.cover_path ?? null,
      image_path: data.get('noimage') === 'on' ? null : product?.image_path ?? null,
      price: Number(text('price')), promo_price: promo ? Number(text('promo_price')) : null, promo_from: promo ? text('promo_from') || null : null, promo_until: promo ? text('promo_until') || null : null,
      buy_url: text('buy_url') || null, sample_url: text('sample_url') || null, receives: text('receives'), needs: text('needs') || null, limits: text('limits') || null, sort_order: Number(text('sort_order')) || 0,
    }, picture, cover);
  }
  return (
    <form onSubmit={submit} className="grid gap-6 rounded-lg border border-border bg-surface p-4 sm:p-5 lg:grid-cols-[1fr_13rem]">
      <div className="grid content-start gap-4 sm:grid-cols-2">
        <label className="text-sm text-muted-foreground">Nama produk<input autoFocus required minLength={2} maxLength={60} value={name} onChange={(event) => setName(event.target.value)} className={field} /></label>
        <label className="text-sm text-muted-foreground">Untuk siapa<select name="audience" defaultValue={product?.audience ?? 'umum'} className={field}>{Object.entries(AUDIENCE).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="text-sm text-muted-foreground sm:col-span-2">Satu kalimat: gunanya apa<input name="tagline" required minLength={5} maxLength={160} defaultValue={product?.tagline} className={field} /></label>
        <label className="text-sm text-muted-foreground">Harga biasa (Rp)<MoneyInput name="price" required defaultValue={product ? Number(product.price) : ''} className={field} /></label>
        <label className="text-sm text-muted-foreground">Urutan di rak<input name="sort_order" type="number" min={0} max={999} defaultValue={product?.sort_order ?? 0} className={field} /></label>
        <fieldset className="grid gap-4 rounded-md border border-border p-4 sm:col-span-2 sm:grid-cols-3">
          <label className="flex items-center gap-3 text-sm font-medium text-foreground sm:col-span-3"><input type="checkbox" checked={promo} onChange={(event) => setPromo(event.target.checked)} className="size-5 shrink-0 accent-primary" />Pasang promo</label>
          {promo && <>
            <label className="text-sm text-muted-foreground">Harga promo (Rp)<MoneyInput name="promo_price" required defaultValue={product?.promo_price ? Number(product.promo_price) : ''} className={field} /></label>
            <label className="text-sm text-muted-foreground">Mulai (kosong: langsung)<input name="promo_from" type="date" defaultValue={product?.promo_from ?? ''} className={field} /></label>
            <label className="text-sm text-muted-foreground">Hari terakhir (kosong: terus)<input name="promo_until" type="date" defaultValue={product?.promo_until ?? ''} className={field} /></label>
            <p className="text-sm text-muted-foreground sm:col-span-3">Tanpa hari terakhir, promo berjalan sampai centang ini kamu lepas. Harga di Lynk.id kamu ubah sendiri, karena pembeli membayar di sana.</p>
          </>}
        </fieldset>
        <label className="text-sm text-muted-foreground sm:col-span-2">Tautan produk di Lynk.id<input name="buy_url" type="url" maxLength={300} placeholder="https://lynk.id/musa_abdl/..." defaultValue={product?.buy_url ?? ''} className={field} /></label>
        <label className="text-sm text-muted-foreground sm:col-span-2">Tautan contoh gratis (boleh kosong)<input name="sample_url" maxLength={300} placeholder="https://" defaultValue={product?.sample_url ?? ''} className={field} /></label>
        <label className="text-sm text-muted-foreground sm:col-span-2">Yang diterima pembeli, satu baris satu hal<textarea name="receives" required rows={4} minLength={3} maxLength={1000} defaultValue={product?.receives} className={field} /></label>
        <label className="text-sm text-muted-foreground">Yang dibutuhkan (boleh kosong)<textarea name="needs" rows={3} maxLength={500} defaultValue={product?.needs ?? ''} className={field} /></label>
        <label className="text-sm text-muted-foreground">Yang belum bisa (boleh kosong)<textarea name="limits" rows={3} maxLength={500} defaultValue={product?.limits ?? ''} className={field} /></label>
        <div className="text-sm text-muted-foreground sm:col-span-2">
          <label>Tangkapan layar produk (boleh kosong)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setPicture(event.target.files?.[0] ?? null)} className={`${field} file:mr-3 file:rounded file:border-0 file:bg-muted file:px-3 file:py-1 file:text-foreground`} /></label>
          {product?.image_url && !picture && <label className="mt-2 flex items-center gap-2 text-foreground"><input name="noimage" type="checkbox" className="size-4 accent-primary" />Hapus gambar yang sekarang</label>}
        </div>
      </div>
      <div className="space-y-4">
        <div className="mx-auto w-40 lg:w-full"><ProductCover name={name || 'Nama produk'} art={art} color={color} picture={cover || drawn ? null : product?.cover_url} /></div>
        <label className="block text-sm text-muted-foreground">Sampul buatan sendiri, tegak (boleh kosong)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setCover(event.target.files?.[0] ?? null)} className={`${field} file:mr-3 file:rounded file:border-0 file:bg-muted file:px-3 file:py-1 file:text-foreground`} /></label>
        {product?.cover_path && !cover && <label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={drawn} onChange={(event) => setDrawn(event.target.checked)} className="size-4 accent-primary" />Pakai sampul bawaan</label>}
        {cover ? <p className="text-sm text-muted-foreground">Sampul dari {cover.name} dipakai setelah disimpan.</p> : drawn && <>
        <label className="block text-sm text-muted-foreground">Gambar sampul<select value={art} onChange={(event) => setArt(event.target.value as CoverArt)} className={field}>{Object.entries(COVER_ARTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="block text-sm text-muted-foreground">Warna sampul<select value={color} onChange={(event) => setColor(event.target.value as CoverColor)} className={field}>{Object.entries(COVER_COLORS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </>}
      </div>
      <div className="flex gap-2 lg:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan'}</Button><Button type="button" variant="outline" disabled={pending} onClick={onCancel}>Batal</Button></div>
    </form>
  );
}
