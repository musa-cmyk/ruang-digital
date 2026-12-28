'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { useGlide } from '@/components/motion/Glide';
import { CashierDemo } from './CashierDemo';
import { SchoolDemo } from './SchoolDemo';
import { TemplateDemo } from './TemplateDemo';
import { WebsiteDemo } from './WebsiteDemo';

const TABS = [
  { id: 'kasir', label: 'Kasir toko', about: 'Catat belanja dan hitung kembalian', hint: 'Ketuk barang, pilih uangnya, lalu Bayar.', Demo: CashierDemo },
  { id: 'sekolah', label: 'Absensi kelas', about: 'Tandai kehadiran, rekapnya jadi sendiri', hint: 'Ubah kehadiran, rekapnya ikut berubah.', Demo: SchoolDemo },
  { id: 'website', label: 'Website usaha', about: 'Ganti nama, warna, dan jenis usaha', hint: 'Tulis nama usahamu dan lihat jadinya.', Demo: WebsiteDemo },
  { id: 'template', label: 'Template siap pakai', about: 'Satu usaha, tiga susunan halaman', hint: 'Pilih susunan dan suasananya.', Demo: TemplateDemo },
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
          {TABS.map((item, index) => <button key={item.id} ref={element => { refs.current[index] = element; }} type="button" role="tab" id={`tab-${item.id}`} aria-selected={active === index} aria-controls="panel-coba" tabIndex={active === index ? 0 : -1} onClick={() => setActive(index)}><strong>{item.label}</strong><span>{item.about}</span></button>)}
        </div>
        <p className="showroom-note">Contoh kecil dengan data karangan. Tidak ada yang disimpan. <Link href="/model">Lihat model lengkapnya</Link></p>
      </div>
      <div className="showroom-stage" role="tabpanel" id="panel-coba" aria-labelledby={`tab-${tab.id}`}>
        <tab.Demo key={tab.id} />
        <div className="stage-foot"><p>{tab.hint}</p><Link href={`/request?layanan=${tab.id}`} className="button water button-line">Minta yang seperti ini</Link></div>
      </div>
    </section>
  );
}
