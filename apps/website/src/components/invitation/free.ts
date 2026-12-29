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
const cloth = (rib: number) => {
  let done = 0;
  const light = Math.cos(((rib * 30 + 40) * Math.PI) / 180);
  return pieces.map((piece) => {
    const wide = 2 * piece.outer * Math.sin(HALF), narrow = (piece.inner / piece.outer) * 50, pad = (0.6 * chord) / wide;
    const style = `--w:${n(wide)};--h:${n(piece.length)};--full:${n(chord)};--all:${n(whole)};--from:${n(done)};clip-path:polygon(${n(50 - narrow - pad)}% 102%,${n(-pad)}% -2%,${n(100 + pad)}% -2%,${n(50 + narrow + pad)}% 102%);--jauh:${n(-piece.inner * Math.cos(HALF))};--tinggi:${n(piece.high)};--miring:${n(piece.slope)}deg`;
    done += piece.length;
    return `<b class="${rib % 2 ? 'tua' : ''}" style="--ruas:${rib * 30}deg;${style};--gelap:${n(Math.max(0, -light) * 0.4)};--terang:${n(Math.max(0, light) * 0.16)}"></b>`;
  });
};
const fringe = (rib: number) => `<b class="rumbai" style="--ruas:${rib * 30}deg;--jauh:${n(-Math.cos(HALF) - 0.004)};--tinggi:-.01;--miring:90deg"></b>`;
const ribs = range(RIBS).sort((one, two) => towards(one) - towards(two)), far = ribs.filter((rib) => towards(rib) < 90), near = ribs.filter((rib) => towards(rib) >= 90);
/** The far half goes ring by ring from the rim inwards, the near half rib by rib. */
export const payungTiga = `<div class="p-tiga"><div class="p-badan"><i class="p-tiang"></i>${far.map(fringe).join('')}${range(pieces.length).reverse().map((ring) => far.map((rib) => cloth(rib)[ring]).join('')).join('')}${near.map((rib) => cloth(rib).join('') + fringe(rib)).join('')}<i class="p-tutup"></i><i class="p-pucuk"></i></div></div>`;
export const payungMedali = '<div class="p-medali"><img src="/contoh/undangan/payung-medali.webp" alt=""></div>';
export const payungScene = (look: Look) => `<div class="p-surya"></div><div class="p-pasangan">${facelessCouple(look)}</div>${payungTiga}<div class="p-bunga"></div><div class="p-bunga-depan"></div>`;
