'use client';

import { useState, type CSSProperties } from 'react';
import { Photo } from './art';

const LAYOUTS = [{ name: 'Katalog', use: 'Untuk yang punya banyak barang' }, { name: 'Profil', use: 'Untuk memperkenalkan usaha' }, { name: 'Acara', use: 'Untuk undangan dan pendaftaran' }];
const MOODS = [{ name: 'Pandan', paper: '#E3EDD3', ink: '#24401F', pop: '#F2B632' }, { name: 'Bata', paper: '#FFE0D1', ink: '#5A2114', pop: '#F0643C' }, { name: 'Malam', paper: '#1C2A44', ink: '#F4F6FA', pop: '#A3FF3F' }];

function Page({ layout }: { layout: number }) {
  if (layout === 0) return <div className="tpl is-catalog"><p><strong>Rumah Anyam</strong><span>Keranjang (2)</span></p><ul>{[['tas', 'Tas rotan'], ['keranjang', 'Keranjang'], ['lampu', 'Lampu'], ['kain', 'Batik']].map(([art, name]) => <li key={art}><span><Photo name={art!} /></span>{name}</li>)}</ul></div>;
  if (layout === 1) return <div className="tpl is-profile"><div><strong>Rumah Anyam</strong><p>Kami menganyam rotan sejak 1998, satu tas butuh dua hari.</p><b>Kenali kami</b></div><Photo name="tas" /></div>;
  return <div className="tpl is-event"><p className="tpl-date"><b>12</b>Juli</p><div><strong>Belajar membatik bersama Rumah Anyam</strong><p>Sabtu, 09.00. Bahan disediakan.</p><b>Daftar</b></div><Photo name="canting" /></div>;
}

export function TemplateDemo() {
  const [layout, setLayout] = useState(0);
  const [mood, setMood] = useState(0);
  const paint = MOODS[mood]!;
  return (
    <div className="try-template" style={{ '--paper': paint.paper, '--ink': paint.ink, '--pop': paint.pop } as CSSProperties}>
      <div className="try-side">
        <ul>{LAYOUTS.map((item, index) => <li key={item.name}><button type="button" aria-pressed={layout === index} onClick={() => setLayout(index)}><span className="try-thumb" aria-hidden="true"><Page layout={index} /></span><span><strong>{item.name}</strong>{item.use}</span></button></li>)}</ul>
        <fieldset><legend>Suasana</legend><div className="try-moods">{MOODS.map((item, index) => <button key={item.name} type="button" aria-pressed={mood === index} onClick={() => setMood(index)}><i style={{ background: `linear-gradient(90deg,${item.paper} 50%,${item.pop} 50%)` }} />{item.name}</button>)}</div></fieldset>
      </div>
      <div className="try-browser is-large"><div className="try-dotsbar" aria-hidden="true"><i /><i /><i /></div><Page key={layout} layout={layout} /></div>
    </div>
  );
}
