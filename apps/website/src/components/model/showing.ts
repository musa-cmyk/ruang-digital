/** One card on screen runs at a time. They take turns, and the card under the pointer goes first. */
export type Card = (on: boolean) => void;
const seen: Card[] = [];
let live: Card | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const TURN = 9000;

function show(card: Card | null, time = TURN) {
  clearTimeout(timer);
  if (live !== card) { live?.(false); live = card; card?.(true); }
  if (card && time) timer = setTimeout(() => show(seen[(seen.indexOf(card) + 1) % seen.length] ?? null), time);
}
const soon = () => { clearTimeout(timer); timer = setTimeout(() => show(seen[0] ?? null), 700); };

export function enter(card: Card) { if (!seen.includes(card)) seen.push(card); if (!live) soon(); }
export function leave(card: Card) {
  if (seen.includes(card)) seen.splice(seen.indexOf(card), 1);
  if (live === card) { show(null); soon(); }
}
export const hold = (card: Card) => { if (seen.includes(card)) show(card, 0); };
export const release = (card: Card) => { if (live === card) show(card, 2500); };
