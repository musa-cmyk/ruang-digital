'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { INVITATION_PLANS, PLAN_FEATURES, priceBook, rupiah, type InvitationModel, type Price } from '@ruang-digital/business';
import { whatsappLink } from '@/lib/site';
import { PromoNote, Was } from '@/components/price/Was';
import type { LivePrice } from '@/lib/prices';
import './packs.css';

const EXAMPLES: Partial<Record<string, { show: InvitationModel; beside: InvitationModel }>> = { FREE: { show: 'payung', beside: 'benang' }, BASIC: { show: 'joglo', beside: 'lampion' } };

const Yes = () => <svg className="yes" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>;
const No = () => <svg className="no" viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 10h9" /></svg>;
const FREE: Price = { price: 0, was: null, until: null };

/** What stays the same while scrolling is measured once for each window size; only the place of the list is read every time. */
let kept: { key: string; items: HTMLElement[]; cover: HTMLElement; at: number[]; rise: number; height: number; sheet: number; sticky: boolean; end: number } | null = null;
function measure(list: HTMLOListElement) {
  const key = `${window.innerWidth}x${window.innerHeight}`;
  if (!kept || kept.key !== key || kept.items[0] !== list.firstElementChild) {
    const all = [...list.children] as HTMLElement[], items = all.slice(0, NATURAL.length), cover = all.at(-1)!;
    const styles = items.map((item) => getComputedStyle(item));
    const tops = styles.map((style) => parseFloat(style.top) || 0);
    let down = 0;
    const at = items.map((item, index) => { down += parseFloat(styles[index]!.marginTop) || 0; const place = down - tops[index]!; down += item.offsetHeight; return place; });
    const body = items[0]!.querySelector<HTMLElement>('.folder-body')!;
    kept = { key, items, cover, at, rise: tops[1]! - tops[0]!, height: body.offsetTop + body.offsetHeight, sheet: body.offsetHeight, sticky: styles[0]!.position === 'sticky', end: tops[4]! + items[4]!.offsetHeight };
  }
  const top = list.getBoundingClientRect().top;
  /* `slack`: how far the comparison still is from the pile. Below zero it already lies over it. */
  return { ...kept, left: kept.at.map((place) => top + place), slack: kept.cover.getBoundingClientRect().top - kept.end };
}
const NATURAL = [0, 1, 2, 3, 4];
const LAST = NATURAL.length - 1;
const calm = () => window.matchMedia('(prefers-reduced-motion:reduce)').matches;

/**
 * Five folders that pile up while the visitor scrolls, each one in front of the one before.
 * Once all five lie there, a click pulls one out: it rises while those in front of it sink, and only when nothing overlaps does it change places.
 */
export function Packs({ prices }: { prices: LivePrice[] }) {
  const priceOf = priceBook(prices);
  const priced = INVITATION_PLANS.map((plan) => (plan.price ? priceOf(`UNDANGAN-${plan.id}`) : FREE));
  const [order, setOrder] = useState(NATURAL);
  const [reached, setReached] = useState(0);
  const [flat, setFlat] = useState(false);
  const [covered, setCovered] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  const now = useRef(NATURAL);
  const busy = useRef(false);
  const next = useRef<number | null>(null);
  const id = useId();
  const mixed = order !== NATURAL;
  const front = mixed ? order[LAST]! : reached;

  const arrange = useCallback((to: number[]) => { now.current = to; setOrder(to); }, []);
  /** First half: `up` rises and `down` sinks until they no longer touch. Then the order changes. Second half: everything goes to its new place. */
  const move = useCallback(async (to: number[], up: number | null, down: number[]) => {
    if (!list.current) return;
    const { items, rise, height } = measure(list.current);
    if (calm()) { arrange(to); return; }
    busy.current = true;
    const from = now.current;
    const place = (index: number, ranks: number[], extra = 0, turn = 0) => `translateY(${(ranks.indexOf(index) - index) * rise + extra}px) rotate(${turn}deg)`;
    const clear = height - rise + 26, lift = up === null ? 0 : Math.round(clear * 0.4);
    const moving = up === null ? down : [up, ...down];
    const away = (index: number) => place(index, from, index === up ? -lift : clear - lift, index === up ? -1 : 0);
    try {
      const first = moving.map((index) => items[index]!.animate([{ transform: place(index, from) }, { transform: away(index) }], { duration: 430, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' }));
      await Promise.all(first.map((animation) => animation.finished));
      flushSync(() => arrange(to));
      const second = moving.map((index) => items[index]!.animate([{ transform: away(index) }, { transform: place(index, to) }], { duration: 620, easing: 'cubic-bezier(.35,0,.12,1)' }));
      first.forEach((animation) => animation.cancel());
      await Promise.all(second.map((animation) => animation.finished));
    } catch { arrange(to); } finally { busy.current = false; }
  }, [arrange]);
  const pull = useCallback(async (index: number) => {
    if (busy.current) { next.current = index; return; }
    const rank = now.current.indexOf(index);
    if (rank < LAST) await move([...now.current.filter((item) => item !== index), index], index, now.current.slice(rank + 1));
    const wanted = next.current;
    next.current = null;
    if (wanted !== null && wanted !== index) await pull(wanted);
  }, [move]);

  useEffect(() => {
    const box = list.current;
    if (!box) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const { left, sheet, sticky, slack, end } = measure(box);
      // The pile steps back a little while the comparison slides over it.
      const over = sticky ? Math.min(1, Math.max(0, -slack / end)) : 0;
      box.style.setProperty('--over', over.toFixed(3));
      setCovered(over > 0.55);
      setFlat(!sticky);
      setReached(Math.max(0, left.findLastIndex((distance) => distance <= sheet * 0.45)));
      // Scrolling back takes the pile apart again, from the last folder on, so the order has to be the usual one.
      if (left[LAST]! > 50 && now.current !== NATURAL && !busy.current) void move(NATURAL, null, [1, 2, 3, 4]);
    };
    const later = () => { frame ||= requestAnimationFrame(read); };
    const watch = new IntersectionObserver(([entry]) => {
      window.removeEventListener('scroll', later);
      if (entry!.isIntersecting) { window.addEventListener('scroll', later, { passive: true }); later(); }
    }, { rootMargin: '200px' });
    watch.observe(box);
    window.addEventListener('resize', later);
    // Letters that arrive late change the heights.
    void document.fonts?.ready.then(() => { kept = null; later(); });
    return () => { kept = null; watch.disconnect(); cancelAnimationFrame(frame); window.removeEventListener('scroll', later); window.removeEventListener('resize', later); };
  }, [move]);

  function choose(index: number) {
    if (!list.current) return;
    const { left, slack, sticky } = measure(list.current);
    if (!sticky) return;
    const by = (top: number) => window.scrollBy({ top, behavior: calm() ? 'instant' : 'smooth' });
    if (left[LAST]! > 1 && !mixed) { if (index !== front) by(left[index]!); return; }
    if (slack < 0) by(slack);
    void pull(index);
  }
  return (
    <section className="packs-box" aria-labelledby={`${id}-judul`}>
      <h3 id={`${id}-judul`}>Paket undangan</h3>
      <PromoNote prices={priced.filter((_, index) => INVITATION_PLANS[index]!.open)} />
      <ol className="folders" ref={list}>
        {INVITATION_PLANS.map((plan, index) => {
          const shown = index === front;
          const under = !flat && (mixed ? !shown : index < front);
          const has = PLAN_FEATURES.filter((feature) => feature.values[index]);
          const lacks = PLAN_FEATURES.filter((feature) => !feature.values[index]);
          const example = EXAMPLES[plan.id];
          return (
            <li key={plan.id} inert={covered} className={`folder is-${plan.id.toLowerCase()}${shown ? ' is-open' : ''}`} style={{ '--i': index, '--at': order.indexOf(index) } as CSSProperties}>
              <button type="button" className="folder-tab" aria-expanded={!under} aria-controls={`${id}-${index}`} onClick={() => choose(index)}>
                <strong>{plan.name}</strong><span>{plan.open ? rupiah(priced[index]!.price) : 'Segera'}</span>
              </button>
              <div className="folder-body" id={`${id}-${index}`} inert={under}>
                <div className="folder-in">
                  <div className="folder-words">
                    <p className="folder-price">{plan.from && <small>Mulai</small>}<Was price={priced[index]!} /><strong>{rupiah(priced[index]!.price)}</strong><span>{`tayang ${plan.life}`}</span>{!plan.open && <em>Segera</em>}</p>
                    <div className={`folder-lists${has.length > 7 ? ' is-long' : ''}`}>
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
                      <span className="folder-phone is-behind"><img src={`/kecil/contoh/undangan/${example.beside}.webp`} alt="" width={440} height={782} loading="lazy" decoding="async" /></span>
                      <span className="folder-phone"><img src={`/kecil/contoh/undangan/${example.show}.webp`} alt="" width={440} height={782} loading="lazy" decoding="async" /></span>
                    </> : plan.id === 'PREMIUM' ? <PremiumArt /> : plan.id === 'LUXURY' ? <LuxuryArt /> : <CustomArt />}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
        <li className="compare">
          <div className="wrap">
          <h3 id={`${id}-banding`}>Perbandingan semua paket</h3>
          <table aria-labelledby={`${id}-banding`}>
            <thead><tr><td />{INVITATION_PLANS.map((plan, index) => <th key={plan.id} scope="col" className={`is-${plan.id.toLowerCase()}`} style={{ '--i': index } as CSSProperties}><span><strong>{plan.name}</strong><b>{plan.price ? <><i>Rp</i>{(priced[index]!.price / 1000).toLocaleString('id-ID')}<i>rb</i></> : <><i>Rp</i>0</>}</b></span></th>)}</tr></thead>
            <tbody>
              <tr><th scope="row">Masa tayang</th>{INVITATION_PLANS.map((plan) => <td key={plan.id}>{plan.life}</td>)}</tr>
              {PLAN_FEATURES.map(({ name, values }) => <tr key={name}><th scope="row">{name}</th>{values.map((value, index) => <td key={index} className={value ? undefined : 'is-lacking'}>{typeof value === 'string' ? value : value ? <><Yes /><span className="sr-only">Ada</span></> : <><No /><span className="sr-only">Tidak ada</span></>}</td>)}</tr>)}
            </tbody>
          </table>
          </div>
        </li>
      </ol>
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
