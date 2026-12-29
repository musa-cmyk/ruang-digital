'use client';

import Link from 'next/link';
import { lazy, Suspense, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { INVITATION_PLANS, PLAN_FEATURES, rupiah, type InvitationModel } from '@ruang-digital/business';
import { whatsappLink } from '@/lib/site';
import './packs.css';

// The moving invitation is fetched only when somebody reaches the folders.
const LivePhone = lazy(() => import('./LivePhone'));
const EXAMPLES: Partial<Record<string, { show: InvitationModel; beside: InvitationModel }>> = { FREE: { show: 'payung', beside: 'benang' }, BASIC: { show: 'joglo', beside: 'lampion' } };

const Yes = () => <svg className="yes" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>;
const No = () => <svg className="no" viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 10h9" /></svg>;
const cost = (plan: (typeof INVITATION_PLANS)[number]) => (plan.price ? rupiah(plan.price) : 'Rp0');

/** Five folders, each one a step higher. The open one comes to the front; what it holds grows with the level. */
export function Packs() {
  const [open, setOpen] = useState(1);
  const [near, setNear] = useState(false);
  const [compare, setCompare] = useState(false);
  const root = useRef<HTMLElement>(null);
  const id = useId();
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setNear(entry!.isIntersecting), { rootMargin: '200px' });
    if (root.current) watch.observe(root.current);
    return () => watch.disconnect();
  }, []);
  function show(index: number, tab: HTMLElement) {
    setOpen(index);
    if (!window.matchMedia('(max-width:960px)').matches) return;
    // On a phone the folder above closes at the same time, so the chosen one is brought back into view.
    setTimeout(() => { const at = tab.getBoundingClientRect().top; if (at < 76 || at > window.innerHeight * 0.5) window.scrollTo({ top: window.scrollY + at - 84, behavior: window.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' }); }, 540);
  }
  return (
    <section className="packs-box" ref={root} aria-labelledby={`${id}-judul`}>
      <h3 id={`${id}-judul`}>Paket undangan</h3>
      <ol className="folders" style={{ '--open': open } as CSSProperties}>
        {INVITATION_PLANS.map((plan, index) => {
          const shown = index === open;
          const has = PLAN_FEATURES.filter((feature) => feature.values[index]);
          const lacks = PLAN_FEATURES.filter((feature) => !feature.values[index]);
          const example = EXAMPLES[plan.id];
          return (
            <li key={plan.id} className={`folder is-${plan.id.toLowerCase()}${shown ? ' is-open' : ''}`} style={{ '--i': index, '--step': Math.max(index, open) } as CSSProperties}>
              <button type="button" className="folder-tab" aria-expanded={shown} aria-controls={`${id}-${index}`} onClick={(event) => show(index, event.currentTarget)}>
                <strong>{plan.name}</strong><span>{plan.open ? cost(plan) : 'Segera'}</span>
              </button>
              <div className="folder-body" id={`${id}-${index}`} inert={!shown}>
                <div className="folder-in">
                  <div className="folder-words">
                    <p className="folder-price">{plan.from && <small>Mulai</small>}<strong>{cost(plan)}</strong><span>{`tayang ${plan.life}`}</span></p>
                    <div className="folder-lists">
                      <div><h4>Yang didapat</h4><ul>{has.map(({ name, values, says }) => <li key={name}><Yes />{typeof values[index] === 'string' ? says(values[index]) : name}</li>)}</ul></div>
                      {lacks.length > 0 && <div className="is-lacking"><h4>Belum termasuk</h4><ul>{lacks.map(({ name }) => <li key={name}><No />{name}</li>)}</ul></div>}
                    </div>
                    <p className="actions">
                      {example ? <><Link className="button water button-dark" href={plan.id === 'FREE' ? '/undangan/buat' : `/undangan/buat?model=${example.show}`}>{`Buat undangan ${plan.name}`}</Link><Link className="button folder-line" href={`/undangan/contoh/${example.show}`} prefetch={false}>Lihat contohnya</Link></>
                        : <a className="button folder-line" href={whatsappLink(`Halo Ruang Digital, tolong kabari saya kalau undangan paket ${plan.name} sudah dibuka.`)}>Kabari kalau sudah buka</a>}
                    </p>
                  </div>
                  <div className="folder-show" aria-hidden="true" inert>
                    {example ? <>
                      <span className="folder-phone is-behind"><img src={`/contoh/undangan/${example.beside}.webp`} alt="" width={540} height={960} loading="lazy" decoding="async" /></span>
                      <span className="folder-phone"><img src={`/contoh/undangan/${example.show}.webp`} alt="" width={540} height={960} loading="lazy" decoding="async" />{shown && near && <Suspense><LivePhone key={example.show} model={example.show} /></Suspense>}</span>
                    </> : plan.id === 'PREMIUM' ? <PremiumArt /> : plan.id === 'LUXURY' ? <LuxuryArt /> : <CustomArt />}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <button type="button" className="button water button-line compare-button" aria-expanded={compare} aria-controls={`${id}-tabel`} onClick={() => setCompare(!compare)}>{compare ? 'Tutup perbandingan' : 'Bandingkan semua'}</button>
      <div className={`compare${compare ? ' is-open' : ''}`} id={`${id}-tabel`} inert={!compare}>
        <div>
          <table>
            <caption className="sr-only">Perbandingan paket undangan</caption>
            <thead><tr><td />{INVITATION_PLANS.map((plan, index) => <th key={plan.id} scope="col" className={`is-${plan.id.toLowerCase()}`} style={{ '--i': index } as CSSProperties}><span><strong>{plan.name}</strong><b>{plan.price ? <><i>Rp</i>{(plan.price / 1000).toLocaleString('id-ID')}<i>rb</i></> : <><i>Rp</i>0</>}</b></span></th>)}</tr></thead>
            <tbody>
              <tr><th scope="row">Masa tayang</th>{INVITATION_PLANS.map((plan) => <td key={plan.id}>{plan.life}</td>)}</tr>
              {PLAN_FEATURES.map(({ name, values }) => <tr key={name}><th scope="row">{name}</th>{values.map((value, index) => <td key={index} className={value ? undefined : 'is-lacking'}>{typeof value === 'string' ? value : value ? <><Yes /><span className="sr-only">Ada</span></> : <><No /><span className="sr-only">Tidak ada</span></>}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/** Drawings of what the coming levels add. They are not yet designs one can choose. */
const PremiumArt = () => (
  <div className="art-premium">
    <span className="folder-phone"><img src="/contoh/undangan/contoh-gapura.webp" alt="" loading="lazy" decoding="async" /></span>
    <span className="chip is-music"><i /><i /><i /><i /><i /><i /><i /><b>Lagu kalian</b></span>
    <span className="chip is-photos"><img src="/contoh/undangan/contoh-wanita.webp" alt="" loading="lazy" /><img src="/contoh/undangan/contoh-taman.webp" alt="" loading="lazy" /><img src="/contoh/undangan/contoh-pria.webp" alt="" loading="lazy" /></span>
    <span className="chip is-wish"><b>12 tamu hadir</b><small>Selamat menempuh hidup baru!</small></span>
    <svg className="is-envelope" viewBox="0 0 120 84"><path d="M4 8h112v72H4z" fill="#fff6e2" /><path d="M4 80l44-40M116 80L72 40" stroke="#e3cfa6" strokeWidth="3" /><path d="M4 8l56 44L116 8z" fill="#f5e2b8" stroke="#e3cfa6" strokeWidth="3" strokeLinejoin="round" /><path d="M60 62c-20-14-13-29-2-24l2 3 2-3c11-5 18 10-2 24z" fill="#d8483b" /></svg>
  </div>
);
const LuxuryArt = () => (
  <div className="art-luxury">
    <div className="screen"><img src="/contoh/undangan/contoh-senja.webp" alt="" loading="lazy" decoding="async" /><b>Ayu &amp; Bima</b></div>
    <div className="film"><span>{['wanita', 'taman', 'pria', 'gapura', 'lokasi', 'wanita', 'taman', 'pria', 'gapura', 'lokasi'].map((name, index) => <img key={index} src={`/contoh/undangan/contoh-${name}.webp`} alt="" loading="lazy" decoding="async" />)}</span></div>
  </div>
);
const CustomArt = () => (
  <svg className="art-custom" viewBox="0 0 420 420" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <g className="grid"><path d="M0 60h420M0 120h420M0 180h420M0 240h420M0 300h420M0 360h420M60 0v420M120 0v420M180 0v420M240 0v420M300 0v420M360 0v420" /></g>
    <g className="ink">
      <path pathLength="1" d="M142 22h136a26 26 0 0 1 26 26v324a26 26 0 0 1-26 26H142a26 26 0 0 1-26-26V48a26 26 0 0 1 26-26z" />
      <path pathLength="1" d="M146 372V170a64 64 0 0 1 128 0v202" />
      <path pathLength="1" d="M178 118c-16-4-18-22-4-26 2-14 22-14 24 0 14 4 12 22-4 26zM226 106c-14-3-16-18-4-22 2-12 18-12 20 0 12 4 10 19-4 22zM252 142c-10-2-12-14-3-17 1-9 14-9 15 0 9 3 7 15-3 17z" />
      <path pathLength="1" d="M186 372c0-60 6-86 22-86s18 26 22 86M190 262a17 17 0 1 0 34 0 17 17 0 1 0-34 0M226 372l2-88h30l4 88M228 250a16 16 0 1 0 32 0 16 16 0 1 0-32 0" />
    </g>
    <g className="pencil"><path d="M0 0l9-26L74-92l17 17L26-9z" fill="#0B1220" /><path d="M9-26L26-9 0 0z" fill="#fff3d6" /><path d="M74-92l17 17 10-10a8 8 0 0 0 0-11l-6-6a8 8 0 0 0-11 0z" fill="#d8483b" /></g>
  </svg>
);
