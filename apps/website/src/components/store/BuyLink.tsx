'use client';

import { countVisit } from '@/components/layout/VisitCounter';

export function BuyLink({ href, slug }: { href: string; slug: string }) {
  return <a href={href} className="button button-dark water" target="_blank" rel="noopener noreferrer" onClick={() => countVisit(`klik/beli-${slug}`)}>Beli di Lynk.id</a>;
}
