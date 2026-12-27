'use client';

import type { Work } from '@/lib/portfolio';
import { countVisit } from '@/components/layout/VisitCounter';

export function OpenLink({ work, className }: { work: Work; className?: string }) {
  if (!work.live_url) return null;
  return <a href={work.live_url} className={className} target="_blank" rel="noopener noreferrer" onClick={() => countVisit(`klik/${work.slug}`)}>{work.category === 'android' ? 'Unduh aplikasinya' : 'Buka karyanya'}</a>;
}
