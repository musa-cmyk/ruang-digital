'use client';

import { useState, type FormEvent } from 'react';
import { Art } from '@/components/home/showroom/art';

const rp = (value: number) => `Rp${value.toLocaleString('id-ID')}`;
const WA = 'Di website aslimu, tombol ini langsung membuka WhatsApp usahamu.';

/* W-1: a caterer. Turmeric, banana leaf and sambal; the menu is the hero of the page. */
const MENU = [
  { kind: 'Nasi kotak', items: [['Ayam bakar sambal matah', 27000], ['Ayam goreng lengkuas', 25000], ['Rendang daging', 34000], ['Ikan nila pesmol', 28000]] },
  { kind: 'Kue basah', items: [['Lemper ayam', 4000], ['Kue lumpur', 3500], ['Risoles sayur', 4000], ['Dadar gulung', 3000]] },
  { kind: 'Tumpeng', items: [['Tumpeng 10 orang', 350000], ['Tumpeng 20 orang', 650000], ['Tumpeng mini', 30000]] },
] as const;
export function FoodSite() {
  const [kind, setKind] = useState(0);
  return (
    <div className="ms ms-food">
      <nav><strong>Dapur Bu Sari</strong><div><button type="button" data-to="menu">Menu</button><button type="button" data-to="pesan">Cara pesan</button><button type="button" data-to="antar">Antar</button></div></nav>
      <header><div><h2>Nasi kotak untuk acaramu, diantar selagi hangat</h2><p>Pesan hari ini, ambil atau diantar besok. Mulai dari 10 kotak.</p><button type="button" className="ms-cta" data-say={WA}>Pesan lewat WhatsApp</button></div><Art name="nasi" /></header>
      <section className="food-menu" data-part="menu">
        <h2>Menu</h2>
        <div role="group" aria-label="Jenis menu">{MENU.map((group, index) => <button key={group.kind} type="button" aria-pressed={kind === index} onClick={() => setKind(index)}>{group.kind}</button>)}</div>
        <ul key={kind}>{MENU[kind]!.items.map(([name, price]) => <li key={name}><span>{name}</span><i aria-hidden="true" /><strong>{rp(price)}</strong></li>)}</ul>
      </section>
      <section className="food-steps" data-part="pesan">
        <h2>Cara pesan</h2>
        <ol><li><strong>Pilih menu dan jumlah</strong>Tulis juga tanggal dan jam acaranya.</li><li><strong>Bayar uang muka</strong>Sisanya dibayar waktu pesanan sampai.</li><li><strong>Kami antar</strong>Kamu dikabari saat pesanan berangkat.</li></ol>
      </section>
      <section className="food-area" data-part="antar"><div><h2>Antar gratis sampai 5 km</h2><p>Lebih jauh dari itu, ongkirnya Rp3.000 per kilometer.</p></div><dl><div><dt>Senin sampai Jumat</dt><dd>07.00–17.00</dd></div><div><dt>Sabtu</dt><dd>06.00–15.00</dd></div><div><dt>Minggu</dt><dd>Khusus pesanan</dd></div></dl></section>
      <footer><p>Jalan Contoh 12, dekat pasar</p><button type="button" className="ms-cta" data-say={WA}>Tanya menu hari ini</button></footer>
    </div>
  );
}

/* W-2: a repairman. Cool steel and safety orange; big rows you can open, like a job list. */
const JOBS = [
  { name: 'Pompa air', from: 75000, time: 'Biasanya selesai dalam 2 jam', text: 'Mati total, air kecil, bunyi kasar, atau menyala terus.' },
  { name: 'Mesin cuci', from: 100000, time: 'Biasanya selesai hari itu juga', text: 'Tidak berputar, tidak membuang air, atau bocor.' },
  { name: 'Kulkas', from: 120000, time: '1 sampai 2 hari', text: 'Tidak dingin, berisik, atau muncul bunga es.' },
  { name: 'Listrik rumah', from: 60000, time: 'Tergantung titiknya', text: 'Tambah stopkontak, ganti sakelar, atau cari korsleting.' },
];
const AREAS = ['Kecamatan Utara', 'Kecamatan Tengah', 'Kecamatan Selatan', 'Kompleks Melati', 'Kompleks Kenanga'];
export function RepairSite() {
  return (
    <div className="ms ms-repair">
      <nav><strong>Bengkel Pak Edi</strong><div><button type="button" data-to="layanan">Layanan</button><button type="button" data-to="wilayah">Wilayah</button><button type="button" data-to="tanya">Tanya jawab</button></div></nav>
      <header><h2>Pompa mati? Kami datang hari ini.</h2><div><p>Servis alat rumah tangga di tempatmu. Harganya disebut dulu sebelum dikerjakan.</p><button type="button" className="ms-cta" data-say={WA}>Panggil teknisi</button></div><Art name="servis" /></header>
      <section className="repair-jobs" data-part="layanan">{JOBS.map((job, index) => <details key={job.name} open={index === 0}><summary><h3>{job.name}</h3><span>mulai {rp(job.from)}</span></summary><p>{job.text}</p><p>{job.time}</p></details>)}</section>
      <section className="repair-promise"><h2>Rusak lagi dalam 30 hari? Kami betulkan gratis.</h2><p>Berlaku untuk kerusakan yang sama, dengan nota servisnya.</p></section>
      <section className="repair-area" data-part="wilayah"><h2>Wilayah yang kami datangi</h2><ul>{AREAS.map((area) => <li key={area}>{area}</li>)}</ul></section>
      <section className="repair-ask" data-part="tanya"><h2>Tanya jawab</h2><dl><div><dt>Kalau tidak jadi diperbaiki?</dt><dd>Cukup bayar ongkos datang Rp30.000.</dd></div><div><dt>Suku cadangnya dari mana?</dt><dd>Kami belikan dan notanya diberikan, atau kamu sediakan sendiri.</dd></div><div><dt>Bisa hari Minggu?</dt><dd>Bisa, asal janjian sehari sebelumnya.</dd></div></dl></section>
      <footer><h2>Ceritakan kerusakannya</h2><button type="button" className="ms-cta" data-say={WA}>Kirim foto lewat WhatsApp</button></footer>
    </div>
  );
}

/* W-3: a workshop. The date carries the page; signing up really counts the seats down. */
const PLAN = [['09.00', 'Kenalan dengan daun pandan', 'Memilih, membelah, dan menghaluskan'], ['10.00', 'Anyaman dasar', 'Pola silang dua, dikerjakan bersama'], ['12.00', 'Istirahat', 'Makan siang disediakan'], ['13.00', 'Membuat tas kecil', 'Hasilnya dibawa pulang']];
export function EventSite() {
  const [seats, setSeats] = useState(8);
  const [done, setDone] = useState('');
  const join = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const name = String(new FormData(event.currentTarget).get('nama') ?? '').trim(); if (!name) return; setDone(name); setSeats((now) => Math.max(0, now - 1)); };
  return (
    <div className="ms ms-event">
      <header><p className="event-date"><b>12</b><span>Juli<br />Sabtu</span></p><div><h2>Sehari belajar menganyam pandan</h2><p>Bersama Rumah Anyam di Balai Desa Contoh. Untuk pemula, semua alat disediakan.</p><button type="button" className="ms-cta" data-to="daftar">Daftar, sisa {seats} kursi</button></div></header>
      <section className="event-plan"><h2>Susunan acara</h2><ol>{PLAN.map(([time, title, text]) => <li key={time}><time>{time}</time><div><strong>{title}</strong><p>{text}</p></div></li>)}</ol></section>
      <section className="event-bring"><Art name="topi" /><div><h2>Yang perlu dibawa</h2><ul><li>Gunting kecil</li><li>Botol minum</li><li>Baju yang nyaman untuk duduk lama</li></ul></div></section>
      <section className="event-join" data-part="daftar"><div><h2>Daftar</h2><p>Biaya {rp(85000)}, sudah termasuk bahan dan makan siang.</p></div>
        {done ? <p className="event-done" role="status"><strong>{done}, kursimu sudah dicatat.</strong>Ini hanya contoh, jadi tidak ada data yang dikirim. <button type="button" onClick={() => setDone('')}>Coba lagi</button></p>
          : <form onSubmit={join}><label>Nama<input name="nama" maxLength={40} required placeholder="Nama karangan saja" /></label><label>Berapa orang<select name="orang" defaultValue="1"><option>1</option><option>2</option><option>3</option></select></label><button type="submit" className="ms-cta">Daftar sekarang</button></form>}
      </section>
      <footer><p>Balai Desa Contoh, parkir di halaman depan</p><button type="button" data-say="Di website aslimu, tombol ini membuka peta ke lokasi acaramu.">Buka peta</button></footer>
    </div>
  );
}

/* T-1: a shop. Quiet sage so the goods stand out; the order becomes one tidy message. */
const GOODS = [
  { name: 'Tas pandan', price: 95000, kind: 'Tas', art: 'tas', turn: 0 }, { name: 'Tas merah muda', price: 105000, kind: 'Tas', art: 'tas', turn: -38 }, { name: 'Keranjang piknik', price: 140000, kind: 'Keranjang', art: 'anyam', turn: 0 },
  { name: 'Keranjang hijau', price: 135000, kind: 'Keranjang', art: 'anyam', turn: 60 }, { name: 'Tikar lipat', price: 120000, kind: 'Tikar', art: 'tikar', turn: 0 }, { name: 'Topi kebun', price: 65000, kind: 'Topi', art: 'topi', turn: 0 },
];
const KINDS = ['Semua', 'Tas', 'Keranjang', 'Tikar', 'Topi'];
export function StoreSite() {
  const [kind, setKind] = useState('Semua');
  const [cart, setCart] = useState<Record<string, number>>({ 'Tas pandan': 1 });
  const lines = GOODS.filter((item) => cart[item.name]);
  const total = lines.reduce((sum, item) => sum + item.price * cart[item.name]!, 0);
  const change = (name: string, by: number) => setCart((now) => ({ ...now, [name]: Math.min(20, Math.max(0, (now[name] ?? 0) + by)) }));
  return (
    <div className="ms ms-store">
      <nav><strong>Rumah Anyam</strong><div><button type="button" data-to="barang">Barang</button><button type="button" data-to="keranjang">Keranjang ({lines.reduce((sum, item) => sum + cart[item.name]!, 0)})</button></div></nav>
      <header><h2>Anyaman pandan, dibuat satu per satu</h2><Art name="anyam" /></header>
      <section className="store-goods" data-part="barang">
        <div role="group" aria-label="Jenis barang">{KINDS.map((item) => <button key={item} type="button" aria-pressed={kind === item} onClick={() => setKind(item)}>{item}</button>)}</div>
        <ul>{GOODS.filter((item) => kind === 'Semua' || item.kind === kind).map((item) => <li key={item.name}><span style={{ filter: item.turn ? `hue-rotate(${item.turn}deg)` : undefined }}><Art name={item.art} /></span><strong>{item.name}</strong><p>{rp(item.price)}</p><button type="button" onClick={() => change(item.name, 1)} aria-label={`Masukkan ${item.name} ke keranjang`}>Tambah</button></li>)}</ul>
      </section>
      <section className="store-cart" data-part="keranjang">
        <div><h2>Keranjang</h2>
          {lines.length === 0 ? <p>Masih kosong. Tambahkan barang dulu.</p> : <ul>{lines.map((item) => <li key={item.name}><span>{item.name}</span><span><button type="button" aria-label={`Kurangi ${item.name}`} onClick={() => change(item.name, -1)}>−</button>{cart[item.name]}<button type="button" aria-label={`Tambah ${item.name}`} onClick={() => change(item.name, 1)}>+</button></span><b>{rp(item.price * cart[item.name]!)}</b></li>)}</ul>}
          <p className="store-total">Total <strong>{rp(total)}</strong></p>
          <button type="button" className="ms-cta" disabled={lines.length === 0} data-say="Di website aslimu, pesan di sebelah terkirim ke WhatsApp tokomu.">Pesan lewat WhatsApp</button></div>
        <figure><figcaption>Pesan yang diterima penjual</figcaption><blockquote>{lines.length ? `Halo Rumah Anyam, saya mau pesan:\n${lines.map((item) => `${cart[item.name]} x ${item.name}`).join('\n')}\nTotal ${rp(total)}` : 'Belum ada pesanan.'}</blockquote></figure>
      </section>
      <footer><p>Dikirim setiap Selasa dan Jumat</p></footer>
    </div>
  );
}
