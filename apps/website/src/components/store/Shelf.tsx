'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ProductCover } from '@ruang-digital/ui/components/product-cover';
import type { Product } from '@/lib/store';
import { Price } from './Price';

const NAMES = { sekolah: 'Sekolah', usaha: 'Usaha', umum: 'Umum' } as const;

export function Shelf({ products }: { products: Product[] }) {
  const [kind, setKind] = useState<Product['audience'] | null>(null);
  const kinds = (Object.keys(NAMES) as Array<Product['audience']>).filter((name) => products.some((product) => product.audience === name));
  const shown = products.filter((product) => !kind || product.audience === kind);
  return (
    <>
      <div className="shelf-head">
        <h2 id="siap-pakai">Siap pakai</h2>
        {kinds.length > 1 && <div className="shelf-filter" role="group" aria-label="Untuk siapa">{[null, ...kinds].map((name) => <button key={name ?? 'semua'} type="button" aria-pressed={kind === name} onClick={() => setKind(name)}>{name ? NAMES[name] : 'Semua'}</button>)}</div>}
      </div>
      <ul className="shelf">
        {shown.map((product) => (
          <li key={product.slug}>
            <Link href={`/etalase/${product.slug}`} className="shelf-book" aria-label={product.name}><ProductCover name={product.name} art={product.cover_art} color={product.cover_color} picture={product.cover} /></Link>
            <div className="shelf-text">
              <Price product={product} />
              <h3><Link href={`/etalase/${product.slug}`}>{product.name}</Link></h3>
              <p>{product.tagline}</p>
              <p className="shelf-more"><Link href={`/etalase/${product.slug}`}>{product.buy_url ? 'Lihat dan beli' : 'Lihat isinya'}</Link>{!product.buy_url && <span>Segera dijual</span>}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
