'use client';

import { useState } from 'react';
import { Photo } from './art';

const rupiah = (value: number) => `Rp${value.toLocaleString('id-ID')}`;
const ITEMS = [
  { name: 'Telur 1 kg', price: 29000, art: 'telur', kind: 'Lauk' },
  { name: 'Tomat 1 kg', price: 14000, art: 'tomat', kind: 'Sayur' },
  { name: 'Cabai merah 1/4 kg', price: 12000, art: 'cabai', kind: 'Sayur' },
  { name: 'Jeruk 1 kg', price: 24000, art: 'jeruk', kind: 'Buah' },
  { name: 'Pisang 1 sisir', price: 18000, art: 'pisang', kind: 'Buah' },
  { name: 'Roti gandum', price: 21000, art: 'roti', kind: 'Lauk' },
];
const KINDS = ['Semua', 'Lauk', 'Sayur', 'Buah'];
/** Exact money, then the notes someone would hand over. */
const notes = (total: number) => [...new Set([total, Math.ceil(total / 20000) * 20000, Math.ceil(total / 50000) * 50000])].slice(0, 3);

export function CashierDemo() {
  const [cart, setCart] = useState([2, 1, 0, 0, 0, 0]);
  const [kind, setKind] = useState(KINDS[0]!);
  const [cash, setCash] = useState<number | null>(null);
  const [done, setDone] = useState<{ total: number; back: number } | null>(null);
  const [today, setToday] = useState({ sales: 13, money: 684000 });
  const total = cart.reduce((sum, quantity, index) => sum + quantity * ITEMS[index]!.price, 0);
  const given = cash !== null && cash >= total ? cash : total;
  const change = (index: number, by: number) => { setDone(null); setCash(null); setCart(cart.map((quantity, i) => (i === index ? Math.min(99, Math.max(0, quantity + by)) : quantity))); };
  const pay = () => { setDone({ total, back: given - total }); setToday({ sales: today.sales + 1, money: today.money + total }); setCart(ITEMS.map(() => 0)); setCash(null); };
  return (
    <div className="try-cashier">
      <div className="try-goods">
        <div className="try-chips" role="group" aria-label="Jenis barang">{KINDS.map((item) => <button key={item} type="button" aria-pressed={kind === item} onClick={() => setKind(item)}>{item}</button>)}</div>
        <ul>{ITEMS.map((item, index) => (kind === 'Semua' || kind === item.kind) && (
          <li key={item.name}><button type="button" onClick={() => change(index, 1)} aria-label={`Tambah ${item.name}, ${rupiah(item.price)}`}>
            <span className="try-pic"><Photo name={item.art} />{cart[index]! > 0 && <b key={cart[index]}>{cart[index]}</b>}</span>
            <strong>{item.name}</strong><span>{rupiah(item.price)}</span>
          </button></li>
        ))}</ul>
      </div>
      <div className="try-bill">
        <div className="try-paper">
          <p className="try-shop"><strong>Toko Contoh</strong><span>Nota {String(today.sales + 1).padStart(3, '0')}</span></p>
          {total > 0 ? (
            <ul>{ITEMS.map((item, index) => cart[index]! > 0 && (
              <li key={item.name}><span>{item.name}</span><span className="try-step"><button type="button" aria-label={`Kurangi ${item.name}`} onClick={() => change(index, -1)}>−</button>{cart[index]}<button type="button" aria-label={`Tambah ${item.name}`} onClick={() => change(index, 1)}>+</button></span><span>{rupiah(cart[index]! * item.price)}</span></li>
            ))}</ul>
          ) : <div className="try-empty" role="status">{done ? <><i aria-hidden="true" /><strong>{rupiah(done.total)} tercatat</strong><span>{done.back > 0 ? `Kembaliannya ${rupiah(done.back)}.` : 'Uangnya pas.'} Ketuk barang untuk nota berikutnya.</span></> : <span>Ketuk barang di sebelah untuk mulai.</span>}</div>}
          <p className="try-total" aria-live="polite"><span>Total</span><strong>{rupiah(total)}</strong></p>
        </div>
        {total > 0 && <div className="try-cash"><div className="try-chips" role="group" aria-label="Uang yang diterima">{notes(total).map((note) => <button key={note} type="button" aria-pressed={given === note} onClick={() => setCash(note)}>{note === total ? 'Uang pas' : rupiah(note)}</button>)}</div><p>Kembalian <strong>{rupiah(given - total)}</strong></p></div>}
        <button type="button" className="button water button-dark" disabled={total === 0} onClick={pay}>Bayar</button>
        <p className="try-today">Hari ini {today.sales} nota, {rupiah(today.money)}</p>
      </div>
    </div>
  );
}
