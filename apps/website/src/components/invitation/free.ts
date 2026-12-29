import type { Look } from '@ruang-digital/business';
import { facelessCouple } from './faceless';

const range = (count: number) => Array.from({ length: count }, (_, index) => index);

/*
 * Payung: one umbrella in three dimensions, twelve ribs of four flat pieces each. The guest first looks straight down
 * on it; opening tips that same umbrella upright, so nothing is swapped along the way. Sizes are shares of its radius.
 */
const RIBS = 12, HALF = Math.PI / RIBS;
const PROFILE: Array<[number, number]> = [[0, 0.6], [0.34, 0.55], [0.66, 0.4], [0.88, 0.2], [1, -0.02]];
const n = (value: number) => value.toFixed(4);
const pieces = PROFILE.slice(1).map(([outer, low], index) => {
  const [inner, high] = PROFILE[index]!; const run = (outer - inner) * Math.cos(HALF), drop = high - low;
  return { inner, outer, high, length: Math.hypot(run, drop), slope: (Math.atan2(drop, run) * 180) / Math.PI };
});
const whole = pieces.reduce((sum, piece) => sum + piece.length, 0), chord = 2 * Math.sin(HALF);
/** Where every rib ends up once the umbrella stands: 0 points away from the guest, 180 towards the guest. */
const SPIN = 45;
const towards = (rib: number) => 180 - Math.abs(((rib * 30 + SPIN) % 360) - 180);
/** Pieces are drawn from the back to the front and each carries its own place, so the browser has nothing to sort. */
export const payungTiga = `<div class="p-tiga"><div class="p-badan"><i class="p-tiang"></i>${range(RIBS).sort((one, two) => towards(one) - towards(two)).map((rib) => {
  let done = 0;
  const light = Math.cos(((rib * 30 + 40) * Math.PI) / 180);
  const cloth = pieces.map((piece) => {
    const wide = 2 * piece.outer * Math.sin(HALF), narrow = (piece.inner / piece.outer) * 50;
    const style = `--w:${n(wide)};--h:${n(piece.length)};--full:${n(chord)};--all:${n(whole)};--from:${n(done)};clip-path:polygon(${n(50 - narrow - 0.6)}% 101%,-0.6% -1%,100.6% -1%,${n(50 + narrow + 0.6)}% 101%);--jauh:${n(-piece.inner * Math.cos(HALF))};--tinggi:${n(piece.high)};--miring:${n(piece.slope)}deg`;
    done += piece.length;
    return `<b class="${rib % 2 ? 'tua' : ''}" style="--ruas:${rib * 30}deg;${style};--gelap:${n(Math.max(0, -light) * 0.4)};--terang:${n(Math.max(0, light) * 0.16)}"></b>`;
  });
  const fringe = `<b class="rumbai" style="--ruas:${rib * 30}deg;--jauh:${n(-Math.cos(HALF) - 0.004)};--tinggi:-.01;--miring:90deg"></b>`;
  return towards(rib) < 90 ? fringe + cloth.reverse().join('') : cloth.join('') + fringe;
}).join('')}<i class="p-tutup"></i><i class="p-pucuk"></i></div></div>`;
export const payungMedali = '<div class="p-medali"><img src="/contoh/undangan/payung-medali.webp" alt=""></div>';
export const payungScene = (look: Look) => `<div class="p-surya"></div><div class="p-pasangan">${facelessCouple(look)}</div>${payungTiga}<div class="p-bunga"></div><div class="p-bunga-depan"></div>`;

/* Benang: a red thread. A bow while it is closed, a heart that joins both names once it is pulled. */
const thread = (d: string, name = '') => `<g class="${name}"><path class="b-tali" pathLength="1" d="${d}"/><path class="b-pilin" d="${d}"/></g>`;
export const pita = `<svg class="b-pita" viewBox="0 0 400 124" aria-hidden="true">${thread('M196 60C176 82 170 96 146 118', 'b-ekor')}${thread('M204 60C224 82 230 96 254 118', 'b-ekor')}${thread('M196 58C150-14 84 0 92 44C98 84 158 82 196 60', 'b-lup')}${thread('M204 58C250-14 316 0 308 44C302 84 242 82 204 60', 'b-lup')}${thread('M-1300 40C-900 90 -500 20 -200 58C-90 84-40 34 40 54C100 68 150 62 194 58', 'b-kiri')}${thread('M1700 70C1300 20 900 96 600 58C490 32 440 84 360 62C300 46 250 54 206 58', 'b-kanan')}<g class="b-simpul"><rect x="187" y="46" width="26" height="25" rx="11" fill="var(--benang)"/><path d="M194 49v19M201 48v21M207 49v19" stroke="#fff" stroke-opacity=".34" stroke-width="2"/></g></svg>`;
export const hati = `<svg class="b-hati" viewBox="0 0 400 124" aria-hidden="true">${thread('M-1300 60C-900 20 -500 50 -200 80C-80 118 60 112 140 98C188 90 238 62 238 34C238 6 206 4 200 32C194 4 162 6 162 34C162 62 212 90 260 98C340 112 480 118 600 80C900 40 1300 30 1700 60')}</svg>`;
