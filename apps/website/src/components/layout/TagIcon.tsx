import { createElement } from 'react';
import icons from './tag-icons.json';

/** Line icons from Lucide (ISC licence, lucide.dev), only the ones the tags use. */
const LINES = icons as unknown as Record<string, Array<[tag: string, set: Record<string, string>]>>;
export function TagIcon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{LINES[name]?.map(([tag, set], index) => createElement(tag, { key: index, ...set }))}</svg>;
}
