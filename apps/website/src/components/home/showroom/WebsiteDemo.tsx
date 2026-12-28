'use client';

import { useState, type CSSProperties } from 'react';
import { Photo } from './art';

const COLORS = [{ name: 'Hijau', value: '#15703C' }, { name: 'Biru', value: '#1D4ED8' }, { name: 'Merah', value: '#B4232A' }, { name: 'Ungu', value: '#6D28D9' }, { name: 'Hitam', value: '#0B1220' }];
const KINDS = [
  { id: 'Kuliner', art: 'nasi', name: 'Dapur Bu Sari', line: 'Pesan hari ini, ambil besok pagi.', button: 'Pesan sekarang', items: ['Nasi kotak', 'Kue basah', 'Tumpeng'] },
  { id: 'Kerajinan', art: 'keranjang', name: 'Rumah Anyam', line: 'Dianyam dengan tangan, dari rotan pilihan.', button: 'Lihat koleksi', items: ['Tas', 'Keranjang', 'Lampu'] },
  { id: 'Jasa servis', art: 'servis', name: 'Bengkel Pak Edi', line: 'Datang ke rumah, garansi satu bulan.', button: 'Panggil teknisi', items: ['Pompa air', 'Mesin cuci', 'Kulkas'] },
];

export function WebsiteDemo() {
  const [kind, setKind] = useState(0);
  const [name, setName] = useState(KINDS[0]!.name);
  const [color, setColor] = useState(COLORS[0]!.value);
  const [round, setRound] = useState(true);
  const shop = KINDS[kind]!;
  const title = name.trim() || 'Nama usahamu';
  const choose = (index: number) => { if (KINDS.some((item) => item.name === name) || !name.trim()) setName(KINDS[index]!.name); setKind(index); };
  const page = (
    <><div className="try-bar"><strong>{title}</strong><span>Menu</span><span>Lokasi</span></div>
      <div className="try-hero"><div><p>{title}</p><span>{shop.line}</span><b>{shop.button}</b></div><Photo name={shop.art} /></div>
      <ul>{shop.items.map((item) => <li key={item}><i />{item}</li>)}</ul></>
  );
  return (
    <div className="try-site" style={{ '--pick': color, '--corner': round ? '14px' : '0px' } as CSSProperties}>
      <div className="try-tools">
        <label>Nama usaha<input value={name} maxLength={24} onChange={(event) => setName(event.target.value)} /></label>
        <fieldset><legend>Jenis usaha</legend><div className="try-chips">{KINDS.map((item, index) => <button key={item.id} type="button" aria-pressed={kind === index} onClick={() => choose(index)}>{item.id}</button>)}</div></fieldset>
        <fieldset><legend>Warna</legend><div className="try-dots">{COLORS.map((item) => <button key={item.value} type="button" aria-label={item.name} aria-pressed={color === item.value} style={{ background: item.value }} onClick={() => setColor(item.value)} />)}</div></fieldset>
        <fieldset><legend>Sudut</legend><div className="try-chips"><button type="button" aria-pressed={round} onClick={() => setRound(true)}>Lembut</button><button type="button" aria-pressed={!round} onClick={() => setRound(false)}>Tegas</button></div></fieldset>
      </div>
      <div className="try-screens" role="img" aria-label={`Contoh situs ${title} di laptop dan HP`}>
        <div className="try-browser"><div className="try-dotsbar" aria-hidden="true"><i /><i /><i /></div>{page}</div>
        <div className="try-mobile">{page}</div>
      </div>
    </div>
  );
}
