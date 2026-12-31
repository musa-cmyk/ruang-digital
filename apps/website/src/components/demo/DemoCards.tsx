import Link from 'next/link';
import { findModel } from '@ruang-digital/business';
import type { ShownDemo } from '@/lib/demo';

/** Demos other people made. The name on the picture is theirs, or one of ours when they did not allow it. */
export function DemoCards({ demos }: { demos: ShownDemo[] }) {
  return <ul className="demo-cards">{demos.map((demo) => { const model = findModel(demo.model); return (
    <li key={demo.id}><Link href={`/demo/contoh/${demo.id}`} prefetch={false}>
      <span className="demo-shot"><img src={model ? `/kecil/contoh/model-${model.code.toLowerCase()}.webp` : '/foto/laptop.webp'} alt="" width={640} height={400} loading="lazy" decoding="async" /></span>
      <strong translate="no">{demo.name}</strong><span>{model?.name ?? 'Dibuat khusus'}</span>
    </Link></li>
  ); })}</ul>;
}
