'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { cheapestTemplate, COMPONENT_PACKS, findModel, HALF_COUNT, priceBook, rupiah, TEMPLATE_CODES, templateOrder, type PurchaseTier } from '@ruang-digital/business';
import { useRobot } from '@/components/robot/useRobot';
import { PromoNote, Was } from '@/components/price/Was';
import type { LivePrice } from '@/lib/prices';

type Sending = { state: 'idle' | 'busy' } | { state: 'failed'; message: string; field?: string };
const MODELS = TEMPLATE_CODES.map((code) => findModel(code)!);
/** A random number for this order, so a second tap or a lost connection never makes a second one. */
const fresh = () => crypto.randomUUID();

export function BuyForm({ prices }: { prices: LivePrice[] }) {
  const router = useRouter();
  const robot = useRobot();
  const priceOf = useMemo(() => priceBook(prices), [prices]);
  const [pack, setPack] = useState<PurchaseTier>('ONE');
  const [codes, setCodes] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [sending, setSending] = useState<Sending>({ state: 'idle' });
  const submission = useRef({ id: '', of: '' });
  const form = useRef<HTMLFormElement>(null);
  const order = templateOrder(codes, pack, priceOf);
  const tier = order?.tier ?? pack;
  const single = cheapestTemplate(priceOf), half = priceOf('TEMPLATE-HALF'), all = priceOf('TEMPLATE-ALL');
  const left = HALF_COUNT - codes.length;

  // A link can bring a choice along: /beli?paket=semua or /beli?kode=W-5,W-7
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search), given = asked.get('paket');
    if (given === 'semua') setPack('ALL'); else if (given === 'pilihan') setPack('HALF');
    const listed = (asked.get('kode') ?? '').toUpperCase().split(',').filter((code) => TEMPLATE_CODES.includes(code));
    if (listed.length) setCodes([...new Set(listed)]);
  }, []);

  const toggle = (code: string) => {
    if (tier === 'ALL') { setPack('ONE'); setCodes(pack === 'ALL' ? TEMPLATE_CODES.filter((item) => item !== code) : codes.filter((item) => item !== code)); return; }
    setCodes(codes.includes(code) ? codes.filter((item) => item !== code) : [...codes, code]);
  };
  const choose = (next: PurchaseTier) => { setPack(next); if (next !== 'ALL' && codes.length > HALF_COUNT) setCodes([]); };

  async function pay(event: FormEvent) {
    event.preventDefault();
    if (!order || sending.state === 'busy') return;
    setSending({ state: 'busy' });
    const body = { paket: pack, kode: codes, harga: order.price, nama: name, email, wa: phone }, of = JSON.stringify(body);
    if (submission.current.of !== of) submission.current = { id: fresh(), of };
    try {
      const response = await robot.send('/api/beli', { submission: submission.current.id, ...body });
      const result = (await response.json()) as { token?: string; message?: string; field?: string };
      if (response.ok && result.token) { router.push(`/beli/${result.token}`); return; }
      setSending({ state: 'failed', message: result.message ?? 'Pesanannya belum tersimpan. Coba lagi sebentar.', field: result.field });
    } catch { setSending({ state: 'failed', message: 'Koneksi terputus. Pilihanmu masih ada, coba tekan lagi.' }); }
  }
  const wrong = (field: string) => (sending.state === 'failed' && sending.field === field ? true : undefined);

  return (
    <div className="buy-room">
      <div className="buy-pick">
        <PromoNote prices={[single, half, all]} />
        <div className="buy-packs" role="group" aria-label="Cara membeli">
          <button type="button" aria-pressed={tier === 'ONE'} onClick={() => choose('ONE')}><strong>Satuan</strong><span className="buy-price"><Was price={single} />{rupiah(single.price)}</span><small>{single.from ? 'Harga mulai, per template' : 'Per template'}</small></button>
          <button type="button" aria-pressed={tier === 'HALF'} onClick={() => choose('HALF')}><strong>{`Pilih ${HALF_COUNT}`}</strong><span className="buy-price"><Was price={half} />{rupiah(half.price)}</span><small>{`Ditambah ${COMPONENT_PACKS.HALF.count} komponen`}</small></button>
          <button type="button" aria-pressed={tier === 'ALL'} onClick={() => choose('ALL')}><strong>{`Semua ${TEMPLATE_CODES.length}`}</strong><span className="buy-price"><Was price={all} />{rupiah(all.price)}</span><small>{`Ditambah ${COMPONENT_PACKS.ALL.count} komponen`}</small></button>
        </div>
        <ul className="buy-list" aria-label="Pilih template">{MODELS.map((model) => { const on = tier === 'ALL' || codes.includes(model.code), price = priceOf(model.code); return (
          <li key={model.code}>
            <button type="button" aria-pressed={on} onClick={() => toggle(model.code)}>
              <span className="buy-shot"><img src={`/kecil/contoh/model-${model.code.toLowerCase()}.webp`} alt="" width={480} height={300} loading="lazy" decoding="async" /><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7" /></svg></span>
              <strong>{model.name}</strong><span>{model.code}{single.from && `, ${rupiah(price.price)}`}</span>
            </button>
            <a href={`/model/${model.code.toLowerCase()}`} target="_blank" rel="noopener" aria-label={`Coba ${model.name}, terbuka di tab baru`}>Coba</a>
          </li>
        ); })}</ul>
      </div>
      <form ref={form} className="buy-sum" onSubmit={pay} noValidate>
        <h2>Pesananmu</h2>
        {order ? (
          <>
            <ul className="buy-gets"><li>{`${order.templates} template website`}</li>{order.components > 0 && <li>{`${order.components} komponen siap salin`}</li>}{order.all && <li>Template baru yang menyusul</li>}</ul>
            {order.tier === 'HALF' && left > 0 && <p className="buy-tip">{pack === 'HALF' ? `Masih bisa pilih ${left} lagi tanpa tambah biaya.` : `Harga paket sudah lebih murah. Kamu masih bisa pilih ${left} lagi tanpa tambah biaya.`}</p>}
            {order.tier === 'ALL' && pack !== 'ALL' && <p className="buy-tip">Sebanyak ini lebih murah ambil semuanya.</p>}
            <p className="buy-total"><span>Total</span><strong>{rupiah(order.price)}</strong></p>
          </>
        ) : <p className="buy-empty">Tekan template yang kamu mau.</p>}
        <label>Nama<input value={name} onChange={(event) => { setName(event.target.value); if (sending.state === 'failed') setSending({ state: 'idle' }); }} autoComplete="name" maxLength={80} required aria-invalid={wrong('nama')} /></label>
        <label>Email<input type="email" value={email} onChange={(event) => { setEmail(event.target.value); if (sending.state === 'failed') setSending({ state: 'idle' }); }} autoComplete="email" maxLength={200} required aria-invalid={wrong('email')} aria-describedby="email-guna" /><small id="email-guna">Invoice dan unduhannya dikirim ke sini.</small></label>
        <label>Nomor WhatsApp (boleh kosong)<input value={phone} onChange={(event) => { setPhone(event.target.value); if (sending.state === 'failed') setSending({ state: 'idle' }); }} autoComplete="tel" inputMode="tel" maxLength={24} placeholder="0812 3456 7890" aria-invalid={wrong('wa')} /></label>
        {sending.state === 'failed' && <p role="alert" className="buy-error">{sending.message}</p>}
        {robot.box}
        <button type="submit" className="button water button-lime" disabled={!order || sending.state === 'busy'}>{sending.state === 'busy' ? 'Menyiapkan...' : 'Lanjut bayar'}</button>
      </form>
      <div className="buy-bar"><span>{order ? <><strong>{rupiah(order.price)}</strong>{`${order.templates} template`}</> : 'Belum ada yang dipilih'}</span><button type="button" className="button water button-lime" disabled={!order} onClick={() => { form.current?.scrollIntoView({ block: 'start' }); form.current?.querySelector('input')?.focus({ preventScroll: true }); }}>Pesan</button></div>
    </div>
  );
}
