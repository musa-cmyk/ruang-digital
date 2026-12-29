'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BadgePercent, ExternalLink, Pencil, RotateCcw } from 'lucide-react';
import { PRICE_GROUPS, promoRows, promoState, TEMPLATE_CODES, type PriceGroupId, type PriceItem, type PriceRow } from '@ruang-digital/business';
import type { CrmResult } from '@ruang-digital/types';
import { Button } from '@ruang-digital/ui/components/button';
import { useConfirm } from '@/components/crm/useConfirm';
import { MoneyInput } from '@/components/form/MoneyInput';
import { rupiah, shortDate } from '@/lib/finance/format';
import { clearPriceAction, savePriceAction, startPromoAction, stopPromosAction } from '@/lib/prices/actions';
import type { StoreProduct } from '@/lib/store/service';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
const panel = 'rounded-lg border border-border bg-surface p-4 sm:p-5';
const NOTES: Partial<Record<PriceGroupId, string>> = { paket: 'Paket berlaku untuk template mana pun, juga yang harga satuannya lebih tinggi.' };
type Promo = Pick<PriceRow, 'price' | 'promo_price' | 'promo_from' | 'promo_until'>;

export function PricesClient({ rows, products, today, siteUrl }: { rows: PriceRow[]; products: StoreProduct[]; today: string; siteUrl: string }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const set = new Map(rows.map((row) => [row.code, row]));

  function run(work: () => Promise<CrmResult<null>>, success: string) {
    setMessage(null);
    start(async () => {
      try {
        const result = await work();
        setMessage({ error: !result.success, text: result.success ? success : result.error.message });
        if (result.success) { setEditing(null); router.refresh(); }
      } catch { setMessage({ error: true, text: 'Belum tersimpan. Periksa koneksi, lalu coba lagi.' }); }
    });
  }
  const LIVE = 'Tersimpan. Situs ikut berubah paling lama 5 menit lagi.';
  async function stop() {
    if (await ask({ title: 'Hentikan semua promo?', description: 'Harga di halaman ini kembali ke harga biasa. Promo buku dan jurnal diatur di Etalase.', confirmLabel: 'Hentikan' })) run(stopPromosAction, 'Promo dihentikan. Situs ikut berubah paling lama 5 menit lagi.');
  }
  async function reset(item: PriceItem) {
    if (await ask({ title: `Kembalikan harga ${item.name}?`, description: TEMPLATE_CODES.includes(item.code) ? 'Harganya ikut harga umum lagi, dan promonya sendiri dilepas.' : `Harganya kembali ke ${rupiah(item.price)}, dan promonya dilepas.`, confirmLabel: 'Kembalikan' })) run(() => clearPriceAction(item.code), LIVE);
  }

  const line = (item: PriceItem) => {
    const own = set.get(item.code), follows = TEMPLATE_CODES.includes(item.code) && !own;
    const now: Promo = own ?? { ...(follows ? set.get('TEMPLATE-ONE') : undefined) ?? { promo_price: null, promo_from: null, promo_until: null, price: item.price } };
    if (editing === item.code) return <li key={item.code} className="col-span-full py-3"><PriceForm item={item} now={follows ? { ...now, promo_price: null, promo_from: null, promo_until: null } : now} pending={pending} onSave={(row) => run(() => savePriceAction(row), LIVE)} onCancel={() => setEditing(null)} /></li>;
    return (
      <li key={item.code} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border/70 py-3 sm:flex-nowrap">
        <div className="min-w-0 grow basis-40 text-sm">
          <p className="font-medium text-foreground">{item.name}{TEMPLATE_CODES.includes(item.code) && <span className="ml-2 font-normal text-muted-foreground" translate="no">{item.code}</span>}</p>
          {(item.about || follows) && <p className="text-muted-foreground">{follows ? 'Ikut harga umum' : item.about}</p>}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <PriceNow now={now} today={today} />
          {own && <Button size="sm" variant="ghost" disabled={pending} aria-label={`Kembalikan harga ${item.name}`} title={TEMPLATE_CODES.includes(item.code) ? 'Ikut harga umum lagi' : `Kembali ke ${rupiah(item.price)}`} onClick={() => reset(item)}><RotateCcw aria-hidden="true" /></Button>}
          <Button size="sm" variant="ghost" disabled={pending} aria-label={`Ubah harga ${item.name}`} title="Ubah" onClick={() => { setMessage(null); setEditing(item.code); }}><Pencil aria-hidden="true" /></Button>
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-6">
      {dialog}
      <div className="flex flex-wrap gap-2">
        {editing !== 'promo' && <Button disabled={pending} onClick={() => { setMessage(null); setEditing('promo'); }}><BadgePercent aria-hidden="true" />Pasang promo acara</Button>}
        {rows.some((row) => row.promo_price !== null) && <Button variant="outline" disabled={pending} onClick={stop}>Hentikan semua promo</Button>}
        <Button asChild variant="outline"><a href={`${siteUrl}/harga`} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Lihat di situs</a></Button>
      </div>
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}
      {editing === 'promo' && <PromoForm rows={rows} pending={pending} onSave={(...promo) => run(() => startPromoAction(...promo), LIVE)} onCancel={() => setEditing(null)} />}
      {PRICE_GROUPS.map((group) => (
        <section key={group.id} className={panel}>
          <h2 className="font-semibold text-foreground">{group.name}</h2>
          {NOTES[group.id] && <p className="mt-1 text-sm text-muted-foreground">{NOTES[group.id]}</p>}
          <ul className="mt-3 grid gap-x-10 lg:grid-cols-2">{group.items.map(line)}</ul>
        </section>
      ))}
      {products.length > 0 && (
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold text-foreground">Buku dan jurnal</h2><Button asChild size="sm" variant="outline"><Link href="/sales/store">Ubah di Etalase</Link></Button></div>
          <ul className="mt-3 grid gap-x-10 lg:grid-cols-2">{products.map((product) => <li key={product.id} className="flex items-center justify-between gap-3 border-t border-border/70 py-3"><p className="min-w-0 text-sm font-medium text-foreground">{product.name}</p><PriceNow now={{ ...product, price: Number(product.price), promo_price: product.promo_price === null ? null : Number(product.promo_price) }} today={today} /></li>)}</ul>
        </section>
      )}
    </div>
  );
}

function PriceNow({ now, today }: { now: Promo; today: string }) {
  const state = promoState(now, today);
  return (
    <div className="text-right text-sm tabular-nums">
      <p className="font-semibold text-foreground">{state === 'RUNNING' && <s className="mr-2 font-normal text-muted-foreground">{rupiah(now.price)}</s>}{rupiah(state === 'RUNNING' ? now.promo_price! : now.price)}</p>
      {state === 'RUNNING' && <p className="text-success">{now.promo_until ? `Promo sampai ${shortDate(now.promo_until)}` : 'Promo sampai dihentikan'}</p>}
      {state === 'SCHEDULED' && <p className="text-muted-foreground">{`Promo ${rupiah(now.promo_price!)} mulai ${shortDate(now.promo_from!)}`}</p>}
      {state === 'ENDED' && <p className="text-muted-foreground">{`Promo selesai ${shortDate(now.promo_until!)}`}</p>}
    </div>
  );
}

const Dates = ({ from, until }: { from?: string | null; until?: string | null }) => <>
  <label className="text-sm text-muted-foreground">Mulai (kosong: langsung)<input name="from" type="date" defaultValue={from ?? ''} className={field} /></label>
  <label className="text-sm text-muted-foreground">Hari terakhir (kosong: terus)<input name="until" type="date" defaultValue={until ?? ''} className={field} /></label>
</>;

function PriceForm({ item, now, pending, onSave, onCancel }: { item: PriceItem; now: Promo; pending: boolean; onSave: (row: PriceRow) => void; onCancel: () => void }) {
  const [promo, setPromo] = useState(now.promo_price !== null);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget), text = (key: string) => String(data.get(key) ?? '');
    onSave({ code: item.code, price: Number(text('price')), promo_price: promo ? Number(text('promo')) : null, promo_from: (promo && text('from')) || null, promo_until: (promo && text('until')) || null });
  }
  return (
    <form onSubmit={submit} className="space-y-4 rounded-md bg-muted p-4">
      <p className="font-medium text-foreground">{item.name}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm text-muted-foreground">Harga biasa (Rp)<MoneyInput name="price" required autoFocus defaultValue={now.price} className={field} /></label>
        {promo && <><label className="text-sm text-muted-foreground">Harga promo (Rp)<MoneyInput name="promo" required defaultValue={now.promo_price ?? ''} className={field} /></label><Dates from={now.promo_from} until={now.promo_until} /></>}
      </div>
      <label className="flex items-center gap-3 text-sm text-foreground"><input type="checkbox" checked={promo} onChange={(event) => setPromo(event.target.checked)} className="size-5 accent-primary" />Pasang promo</label>
      <div className="flex gap-2"><Button type="submit" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan'}</Button><Button type="button" variant="ghost" disabled={pending} onClick={onCancel}>Batal</Button></div>
    </form>
  );
}

function PromoForm({ rows, pending, onSave, onCancel }: { rows: PriceRow[]; pending: boolean; onSave: (groups: PriceGroupId[], percent: number, from: string | null, until: string | null) => void; onCancel: () => void }) {
  const [groups, setGroups] = useState<PriceGroupId[]>(['template', 'paket']);
  const [percent, setPercent] = useState('25');
  const result = promoRows(groups, Math.min(90, Math.max(0, Number(percent) || 0)), null, null, rows);
  const names = new Map(PRICE_GROUPS.flatMap((group) => group.items.map((item) => [item.code, item.code === 'TEMPLATE-ONE' ? 'Template satuan' : item.name] as const)));
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave(groups, Number(percent), String(data.get('from') ?? '') || null, String(data.get('until') ?? '') || null);
  }
  return (
    <form onSubmit={submit} className={`${panel} space-y-4`}>
      <h2 className="font-semibold text-foreground">Promo acara</h2>
      <fieldset className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-foreground"><legend className="mb-2 text-muted-foreground">Yang ikut promo</legend>
        {PRICE_GROUPS.map((group) => <label key={group.id} className="flex items-center gap-2"><input type="checkbox" className="size-5 accent-primary" checked={groups.includes(group.id)} onChange={(event) => setGroups(event.target.checked ? [...groups, group.id] : groups.filter((id) => id !== group.id))} />{group.name}</label>)}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm text-muted-foreground">Potongan (persen)<input type="number" min={1} max={90} required value={percent} onChange={(event) => setPercent(event.target.value)} className={field} /></label>
        <Dates />
      </div>
      {result.length > 0 && <ul className="grid gap-x-10 text-sm tabular-nums sm:grid-cols-2">{result.map((row) => <li key={row.code} className="flex justify-between gap-3 border-t border-border/70 py-2"><span className="text-foreground">{names.get(row.code)}</span><span><s className="mr-2 text-muted-foreground">{rupiah(row.price)}</s><strong className="text-foreground">{rupiah(row.promo_price!)}</strong></span></li>)}</ul>}
      <div className="flex gap-2"><Button type="submit" disabled={pending || result.length === 0}>{pending ? 'Menyimpan...' : 'Pasang promo'}</Button><Button type="button" variant="ghost" disabled={pending} onClick={onCancel}>Batal</Button></div>
    </form>
  );
}
