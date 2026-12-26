'use client';

import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { useGlide } from '@/components/motion/Glide';

const rupiah = (value: number) => `Rp${value.toLocaleString('id-ID')}`;

function WebsiteDemo() {
  const colors = [{ name: 'Biru', value: '#1D4ED8' }, { name: 'Hijau', value: '#15703C' }, { name: 'Merah', value: '#B4232A' }, { name: 'Ungu', value: '#6D28D9' }];
  const [name, setName] = useState('Dapur Bu Sari');
  const [color, setColor] = useState(colors[1]!.value);
  return (
    <div className="demo demo-site" style={{ '--pick': color } as CSSProperties}>
      <div className="demo-tools">
        <label>Nama usaha<input value={name} maxLength={28} onChange={event => setName(event.target.value)} /></label>
        <fieldset><legend>Warna</legend>{colors.map(item => <button key={item.value} type="button" aria-label={item.name} aria-pressed={color === item.value} style={{ background: item.value }} onClick={() => setColor(item.value)} />)}</fieldset>
      </div>
      <div className="site-frame">
        <div className="site-bar"><strong>{name || 'Nama usahamu'}</strong><span>Menu</span><span>Lokasi</span></div>
        <div className="site-hero"><p>{name || 'Nama usahamu'}</p><span>Pesan hari ini, ambil besok pagi.</span><b>Pesan lewat WhatsApp</b></div>
        <div className="site-items"><span>Nasi kotak</span><span>Kue basah</span><span>Tumpeng</span></div>
      </div>
    </div>
  );
}

function CashierDemo() {
  const items = [{ name: 'Semen 40 kg', price: 62000 }, { name: 'Paku 1 kg', price: 21000 }, { name: 'Cat tembok 5 kg', price: 145000 }, { name: 'Kuas 3 inci', price: 14000 }];
  const [cart, setCart] = useState<number[]>([2, 0, 1, 0]);
  const [paid, setPaid] = useState(0);
  const total = cart.reduce((sum, quantity, index) => sum + quantity * items[index]!.price, 0);
  const change = (index: number, by: number) => { setPaid(0); setCart(cart.map((quantity, i) => (i === index ? Math.min(99, Math.max(0, quantity + by)) : quantity))); };
  return (
    <div className="demo demo-cashier">
      <div className="goods">{items.map((item, index) => <button key={item.name} type="button" onClick={() => change(index, 1)}><strong>{item.name}</strong><span>{rupiah(item.price)}</span></button>)}</div>
      <div className="receipt">
        <ul>{items.map((item, index) => cart[index]! > 0 && <li key={item.name}><span>{item.name}</span><span className="stepper"><button type="button" aria-label={`Kurangi ${item.name}`} onClick={() => change(index, -1)}>−</button>{cart[index]}<button type="button" aria-label={`Tambah ${item.name}`} onClick={() => change(index, 1)}>+</button></span><span>{rupiah(cart[index]! * item.price)}</span></li>)}</ul>
        {total === 0 && <p>{paid ? `Pembayaran ${rupiah(paid)} tercatat.` : 'Ketuk barang untuk mulai mencatat.'}</p>}
        <div className="total" aria-live="polite"><span>Total</span><strong>{rupiah(total)}</strong></div>
        <button type="button" className="button water button-dark" disabled={total === 0} onClick={() => { setPaid(total); setCart(items.map(() => 0)); }}>Bayar</button>
      </div>
    </div>
  );
}

function SchoolDemo() {
  const students = ['Aisyah', 'Bagas', 'Citra', 'Dimas', 'Farah'];
  const states = ['Hadir', 'Izin', 'Sakit', 'Alpa'];
  const [marks, setMarks] = useState([0, 0, 2, 0, 1]);
  return (
    <div className="demo demo-school">
      <ul className="roster">{students.map((student, row) => (
        <li key={student}><span>{student}</span><div role="group" aria-label={`Kehadiran ${student}`}>{states.map((state, value) => <button key={state} type="button" aria-pressed={marks[row] === value} onClick={() => setMarks(marks.map((mark, i) => (i === row ? value : mark)))}>{state}</button>)}</div></li>
      ))}</ul>
      <dl className="recap" aria-live="polite">{states.map((state, value) => <div key={state}><dt>{state}</dt><dd>{marks.filter(mark => mark === value).length}</dd></div>)}</dl>
    </div>
  );
}

function TemplateDemo() {
  const templates = ['Katalog', 'Profil', 'Acara'];
  const [active, setActive] = useState(0);
  return (
    <div className="demo demo-template">
      <div className="choices" role="group" aria-label="Pilih template">{templates.map((template, index) => <button key={template} type="button" aria-pressed={active === index} onClick={() => setActive(index)}>{template}</button>)}</div>
      {active === 0 && <div className="tpl tpl-catalog"><strong>Rumah Anyam</strong><span>Tas pandan</span><span>Keranjang</span><span>Tikar</span><span>Topi</span></div>}
      {active === 1 && <div className="tpl tpl-profile"><strong>Rumah Anyam</strong><p>Kerajinan anyaman pandan, dibuat dengan tangan.</p><span>Tentang kami</span><span>Hubungi</span></div>}
      {active === 2 && <div className="tpl tpl-event"><strong>Belajar menganyam bersama Rumah Anyam</strong><p>Sabtu, 09.00</p><span>Daftar</span></div>}
    </div>
  );
}

const TABS = [
  { id: 'kasir', label: 'Kasir toko', hint: 'Ketuk barang, totalnya terhitung sendiri.', Demo: CashierDemo },
  { id: 'sekolah', label: 'Absensi kelas', hint: 'Ubah kehadiran, rekapnya ikut berubah.', Demo: SchoolDemo },
  { id: 'website', label: 'Website usaha', hint: 'Ganti nama dan warnanya.', Demo: WebsiteDemo },
  { id: 'template', label: 'Template siap pakai', hint: 'Satu usaha, tiga susunan halaman.', Demo: TemplateDemo },
] as const;

export function Showroom() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const tab = TABS[active]!;
  const list = useRef<HTMLDivElement>(null);
  const drop = useGlide(list, '[role=tab]', '[aria-selected=true]', active);
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (active + step + TABS.length) % TABS.length;
    setActive(next);
    refs.current[next]?.focus();
  };
  return (
    <section className="showroom" aria-labelledby="coba">
      <div className="showroom-side">
        <h2 id="coba">Coba dulu, langsung di sini</h2>
        <div role="tablist" aria-labelledby="coba" ref={list} onKeyDown={onKeyDown}>
          {drop}
          {TABS.map((item, index) => <button key={item.id} ref={element => { refs.current[index] = element; }} type="button" role="tab" id={`tab-${item.id}`} aria-selected={active === index} aria-controls="panel-coba" tabIndex={active === index ? 0 : -1} onClick={() => setActive(index)}>{item.label}</button>)}
        </div>
        <p className="showroom-note">Contoh kecil dengan data karangan. Tidak ada yang disimpan.</p>
      </div>
      <div className="showroom-stage" role="tabpanel" id="panel-coba" aria-labelledby={`tab-${tab.id}`}>
        <p className="stage-hint">{tab.hint}</p>
        <tab.Demo key={tab.id} />
        <Link href={`/request?layanan=${tab.id}`} className="stage-link">Minta yang seperti ini</Link>
      </div>
    </section>
  );
}
