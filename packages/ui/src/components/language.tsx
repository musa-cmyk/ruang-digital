'use client';

import { useEffect, useSyncExternalStore } from 'react';

/**
 * Indonesian is the language everything is written in. English is laid over it in the browser from one dictionary per app:
 * exact sentences first, then sentences with a changing part (`{}`), then dates. What has no entry stays Indonesian.
 * Names, numbers and what people typed are never touched; `translate="no"` protects anything else, such as printed documents.
 */
export type Language = 'id' | 'en';
type Dictionary = Record<string, string>;
const KEY = 'rd-lang';
const ATTRIBUTES = ['aria-label', 'title', 'placeholder', 'alt'] as const;
const listeners = new Set<() => void>();

function read(): Language { try { return localStorage.getItem(KEY) === 'en' ? 'en' : 'id'; } catch { return 'id'; } }
function choose(next: Language) {
  try { localStorage.setItem(KEY, next); } catch { /* the choice then lasts until the page is closed */ }
  current = next;
  listeners.forEach((listener) => listener());
}
let current: Language | undefined;
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function useLanguage(): Language { return useSyncExternalStore(subscribe, () => (current ??= read()), () => 'id'); }

/** Runs before the first paint, so an English reader never sees a flash of Indonesian. It gives up after 2.5 seconds. */
export const languageScript = `try{if(localStorage.getItem('${KEY}')==='en'){var h=document.documentElement;h.lang='en';h.dataset.langWait='';setTimeout(function(){delete h.dataset.langWait},2500)}}catch(e){}`;

const MONTHS: Dictionary = { Januari: 'January', Februari: 'February', Maret: 'March', April: 'April', Mei: 'May', Juni: 'June', Juli: 'July', Agustus: 'August', September: 'September', Oktober: 'October', November: 'November', Desember: 'December', Jan: 'Jan', Feb: 'Feb', Mar: 'Mar', Apr: 'Apr', Jun: 'Jun', Jul: 'Jul', Agu: 'Aug', Agt: 'Aug', Sep: 'Sep', Okt: 'Oct', Nov: 'Nov', Des: 'Dec' };
const DAYS: Dictionary = { Senin: 'Monday', Selasa: 'Tuesday', Rabu: 'Wednesday', Kamis: 'Thursday', Jumat: 'Friday', Sabtu: 'Saturday', Minggu: 'Sunday' };
const NAMES = Object.keys(MONTHS).join('|');
const DATE = new RegExp(`(\\d{1,2} )(${NAMES})\\b|\\b(${NAMES})( \\d{2,4})\\b`, 'g');
const DAY = new RegExp(`\\b(${Object.keys(DAYS).join('|')})(?=, \\d)`, 'g');
const dates = (text: string) => text.replace(DAY, (name) => DAYS[name]!).replace(DATE, (_, day?: string, a?: string, b?: string, year?: string) => (a ? `${day}${MONTHS[a]}` : `${MONTHS[b!]}${year}`));

export function createTranslator(dictionary: Dictionary): (text: string) => string {
  const patterns = Object.entries(dictionary).filter(([key]) => key.includes('{}')).sort((a, b) => b[0].length - a[0].length)
    .map(([key, value]) => ({ test: new RegExp(`^${key.split('{}').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)')}$`), parts: value.split('{}') }));
  const seen = new Map<string, string>();
  const phrase = (text: string, depth: number): string => {
    const exact = Object.hasOwn(dictionary, text) ? dictionary[text] : undefined;
    if (exact !== undefined) return exact;
    if (depth < 3) for (const { test, parts } of patterns) {
      const match = test.exec(text);
      if (match) return parts.map((part, index) => part + (index < parts.length - 1 ? whole(match[index + 1]!, depth + 1) : '')).join('');
    }
    return dates(text);
  };
  const whole = (text: string, depth: number): string => {
    const core = text.trim();
    if (!core || !/[A-Za-z]/.test(core)) return text;
    const start = text.indexOf(core);
    return text.slice(0, start) + phrase(core.replace(/\s+/g, ' '), depth) + text.slice(start + core.length);
  };
  return (text) => {
    let result = seen.get(text);
    if (result === undefined) { result = whole(text, 0); if (seen.size < 5000) seen.set(text, result); }
    return result;
  };
}

/** React must first take over a server-rendered element; changing its text earlier would make React throw it away. */
const ready = (element: Element) => { for (const key in element) if (key.startsWith('__reactFiber$')) return true; return false; };
const SKIP = 'script,style,textarea,code,[translate="no"]';

function overlay(translate: (text: string) => string) {
  const texts = new Map<Text, { from: string; to: string }>();
  const attributes = new Map<Element, Map<string, { from: string; to: string }>>();
  const started = performance.now();
  let waiting = new Set<Node>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const later = (node: Node) => { waiting.add(node); timer ??= setTimeout(() => { timer = undefined; const nodes = waiting; waiting = new Set(); nodes.forEach((item) => { if (item.isConnected) visit(item); }); }, 40); };
  const takeable = (element: Element) => ready(element) || performance.now() - started > 8000;

  function text(node: Text) {
    const parent = node.parentElement;
    if (!parent || parent.closest(SKIP)) return;
    const known = texts.get(node);
    if (known && known.to === node.data) return;
    const inTitle = parent.tagName === 'TITLE';
    if (!inTitle && !takeable(parent)) { later(node); return; }
    const from = node.data, to = inTitle ? from.split(' | ').map((part) => translate(part)).join(' | ') : translate(from);
    if (to === from) { texts.delete(node); return; }
    texts.set(node, { from, to });
    node.data = to;
  }
  function element(node: Element) {
    if (node.closest(SKIP.replace('textarea,', ''))) return;
    for (const name of ATTRIBUTES) {
      const from = node.getAttribute(name);
      if (!from) continue;
      const known = attributes.get(node)?.get(name);
      if (known && known.to === from) continue;
      if (!takeable(node)) { later(node); return; }
      const to = translate(from);
      if (to === from) continue;
      if (!attributes.has(node)) attributes.set(node, new Map());
      attributes.get(node)!.set(name, { from, to });
      node.setAttribute(name, to);
    }
  }
  function visit(root: Node) {
    if (root instanceof Text) { text(root); return; }
    if (!(root instanceof Element)) return;
    element(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    while (walker.nextNode()) { if (walker.currentNode instanceof Text) text(walker.currentNode); else element(walker.currentNode as Element); }
  }
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'childList') { record.addedNodes.forEach(visit); record.removedNodes.forEach((node) => { if (node instanceof Text) texts.delete(node); }); } else if (record.type === 'characterData') text(record.target as Text); else element(record.target as Element);
    }
  });
  visit(document.body);
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRIBUTES] });
  // The page title may sit in the head or, while a page is still arriving, in the body.
  document.head.querySelectorAll('title').forEach(visit);
  const head = new MutationObserver((records) => records.forEach((record) => { if (record.type === 'characterData') text(record.target as Text); else record.addedNodes.forEach((node) => { if (node instanceof Text || node.nodeName === 'TITLE') visit(node); }); }));
  head.observe(document.head, { subtree: true, childList: true, characterData: true });
  return () => {
    observer.disconnect(); head.disconnect(); clearTimeout(timer);
    texts.forEach(({ from, to }, node) => { if (node.data === to) node.data = from; });
    attributes.forEach((names, node) => names.forEach(({ from, to }, name) => { if (node.getAttribute(name) === to) node.setAttribute(name, from); }));
  };
}

export function LanguageOverlay({ load }: { load: () => Promise<Dictionary> }) {
  const language = useLanguage();
  useEffect(() => {
    if (language !== 'en') return;
    let stop: (() => void) | undefined, left = false;
    const root = document.documentElement;
    load().then((dictionary) => { if (left) return; root.lang = 'en'; stop = overlay(createTranslator(dictionary)); }, () => undefined)
      .finally(() => { setTimeout(() => { delete root.dataset.langWait; }, 60); });
    return () => { left = true; stop?.(); root.lang = 'id'; };
  }, [language, load]);
  return null;
}

/** An icon only; its name is for screen readers and the tooltip, written in the language it leads to. */
export function LanguageButton({ className }: { className?: string }) {
  const english = useLanguage() === 'en';
  const label = english ? 'Ganti ke bahasa Indonesia' : 'Switch to English';
  return (
    <button type="button" translate="no" lang={english ? 'id' : 'en'} className={className} aria-label={label} title={label} aria-pressed={english} onClick={() => choose(english ? 'id' : 'en')}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 5.500h11M8.500 3v2.500M11.500 5.500c-1 4-3.800 7.200-7.500 9M5.800 8.600c1.200 2.600 3.200 4.600 6 5.900M11.500 21l4.500-10.500L20.500 21M13.200 17.200h5.700" /></svg>
    </button>
  );
}
