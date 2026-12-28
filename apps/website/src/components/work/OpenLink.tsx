'use client';

import type { Work } from '@/lib/portfolio';
import { countVisit } from '@/components/layout/VisitCounter';
import { Icon } from './icons';

export function OpenLink({ work, className, icon }: { work: Work; className?: string; icon?: boolean }) {
  if (!work.live_url) return null;
  const label = work.category === 'android' ? 'Unduh aplikasinya' : 'Buka karyanya';
  return <a href={work.live_url} className={icon ? 'icon-button' : className} target="_blank" rel="noopener noreferrer" onClick={() => countVisit(`klik/${work.slug}`)}>{icon ? <><Icon name={work.category === 'android' ? 'download' : 'open'} /><span className="tip">{label}</span></> : label}</a>;
}
