/**
 * @file packages/business/src/search.ts
 * @description A small search that forgives typing mistakes: "pasar malm" finds the night market and says what was meant.
 */
import { TAGS, type TagId } from './tags';

export interface Findable { id: string; title: string; note: string; tags: readonly TagId[]; words: readonly string[] }
export interface Found<T> { items: T[]; /** The query as it was understood, only when something had to be corrected. */ meant: string | null; /** Subjects of what was found, for looking further. */ tags: TagId[] }

/** Words that say nothing about the subject. */
const EMPTY = new Set('yang untuk buat bikin saya aku kami mau cari dan di ke dari dengan atau web website situs template templat tema model contoh jual beli jualan'.split(' '));
export const wordsOf = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean);

/** How many keys were hit wrong: a missing, extra, wrong or swapped letter counts as one. Stops counting beyond `most`. */
export function mistakes(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before: number[] = [], last = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i]; let low = i;
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1];
      let value = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, before[j - 2]! + 1);
      row.push(value); low = Math.min(low, value);
    }
    if (low > most) return most + 1;
    before = last; last = row;
  }
  return last[b.length]!;
}
const allowed = (length: number) => (length < 4 ? 0 : length < 6 ? 1 : length < 10 ? 2 : 3);

/** Someone after one kind of invitation gets the other kinds as well. */
const PARTIES: TagId[] = ['nikah', 'ultah', 'aqiqah', 'khitan', 'wisuda', 'syukuran', 'pengajian'];
const withParties = (tags: TagId[]) => (tags[0] && PARTIES.includes(tags[0]) ? [...new Set([tags[0], ...PARTIES, ...tags])] : tags);

type Entry<T> = { item: T; words: Map<string, number> };
/** Everything that can be found, with how much each word weighs. Build it once per list. */
export function searchIndex<T extends Findable>(items: readonly T[]) {
  const entries: Array<Entry<T>> = [], common = new Map<string, number>();
  for (const item of items) {
    const words = new Map<string, number>(), add = (text: string, weight: number) => { for (const word of wordsOf(text)) words.set(word, Math.max(words.get(word) ?? 0, weight)); };
    add(item.title, 10); item.words.forEach((text) => add(text, 7));
    item.tags.forEach((tag, place) => { add(TAGS[tag].name, 8 - Math.min(place, 4)); add(TAGS[tag].words, 5 - Math.min(place, 3)); });
    add(item.note, 3); words.set(item.id.toLowerCase(), 12);
    entries.push({ item, words });
    for (const [word, weight] of words) if (weight > 2) common.set(word, (common.get(word) ?? 0) + weight);
  }
  const known = [...common.keys()];

  /** The known word closest to a mistyped one, or null. */
  function nearest(word: string): string | null {
    let best: string | null = null, low = Infinity;
    const most = allowed(word.length);
    if (most === 0) return null;
    for (const other of known) {
      if (other.length < 4 || /\d/.test(other)) continue;
      const wrong = mistakes(word, other, most);
      if (wrong > most) continue;
      // People rarely get the first letter wrong; between equals the more common word wins.
      const cost = wrong + (word[0] === other[0] ? 0 : 0.8) - Math.min(0.4, (common.get(other) ?? 0) / 400);
      if (cost < low) { low = cost; best = other; }
    }
    return best;
  }

  const begins = (word: string) => known.some((other) => other.startsWith(word) || (word.length > 3 && other.includes(word)));
  const phrases = entries.map((entry) => [entry.item.title, ...entry.item.words].map((text) => wordsOf(text).join(' ')));
  // A word that exists is taken as it is, so "guru" does not bring up "gurun".
  const weigh = (entry: Entry<T>, word: string) => { if (common.has(word)) return entry.words.get(word) ?? 0; let top = 0; for (const [other, weight] of entry.words) top = Math.max(top, other === word ? weight : other.startsWith(word) ? weight * 0.8 : word.length > 3 && other.includes(word) ? weight * 0.5 : 0); return top; };
  function rank(wanted: string[], phrase: string) {
    const rows = entries.map((entry, index) => { const each = wanted.map((word) => weigh(entry, word)); return { entry, hits: each.filter(Boolean).length, score: each.reduce((sum, value) => sum + value, 0) + (phrase.includes(' ') && phrases[index]!.some((text) => text === phrase) ? 14 : 0) }; });
    // Works that fit every word; only when there are none, those that fit most of them.
    const most = rows.reduce((high, row) => Math.max(high, row.hits), 0);
    return { most, rows: rows.filter((row) => row.hits > 0 && row.hits === most).sort((a, b) => b.score - a.score) };
  }

  return function find(query: string): Found<T> | null {
    const typed = wordsOf(query), code = query.trim().toLowerCase();
    const exact = entries.filter((entry) => entry.item.id.toLowerCase() === code);
    if (exact.length) return { items: exact.map((entry) => entry.item), meant: null, tags: [...exact[0]!.item.tags] };
    const useful = typed.filter((word) => !EMPTY.has(word));
    if (useful.length === 0) return null;
    const read = new Map<string, string>(), plain = new Map<string, string>();
    for (const word of useful) {
      if (begins(word)) continue;
      // "bajunya" is simply "baju".
      const bare = word.replace(/(nya|ku|mu|kan|an)$/, '');
      if (bare !== word && bare.length > 3 && known.includes(bare)) { plain.set(word, bare); continue; }
      const better = nearest(word);
      if (better) read.set(word, better); else { const inside = known.filter((other) => other.length > 3 && word.startsWith(other)).sort((a, b) => b.length - a.length)[0]; if (inside) plain.set(word, inside); }
    }
    const apply = (fixes: Map<string, string>) => useful.map((word) => fixes.get(word) ?? plain.get(word) ?? word);
    let wanted = apply(read), found = rank(wanted, typed.map((word) => read.get(word) ?? word).join(' '));
    // A guess that does not go with the other words is no help: "roti bakar" is not "roti bazar".
    if (read.size > 0 && useful.length > 1 && found.most < useful.length) { const sure = apply(new Map()), again = rank(sure, typed.join(' ')); if (again.most > 0 && again.most >= found.most) { read.clear(); wanted = sure; found = again; } }
    const { rows } = found; const subjects = new Map<TagId, number>(), said = wanted.join(' ');
    rows.slice(0, 8).forEach((row, place) => row.entry.item.tags.forEach((tag, at) => subjects.set(tag, (subjects.get(tag) ?? 0) + row.score / (1 + place * 0.4) / (1 + at * 0.5))));
    return { items: rows.map((row) => row.entry.item), meant: read.size > 0 && rows.length > 0 ? typed.map((word) => read.get(word) ?? word).join(' ') : null,
      tags: withParties([...subjects].sort((a, b) => b[1] - a[1]).map(([tag]) => tag)).filter((tag) => wordsOf(TAGS[tag].name).join(' ') !== said).slice(0, 7) };
  };
}
