'use client';

import { useState } from 'react';
import type { Model } from '@ruang-digital/business';
import { Few } from '@/components/layout/Few';
import { ModelCard } from './ModelCard';

const KINDS = [['', 'Semua'], ['website', 'Website'], ['kasir', 'Toko dan kasir'], ['sekolah', 'Sekolah']] as const;

export function ModelList({ models }: { models: Model[] }) {
  const [kind, setKind] = useState('');
  const shown = models.filter((model) => !kind || model.service === kind || model.also?.some((item) => item === kind));
  return (
    <>
      <div className="wrap model-kinds" role="group" aria-label="Jenis model">
        {KINDS.map(([id, label]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}>{label}</button>)}
      </div>
      <Few key={kind} className="wrap model-list" count={shown.length}>{shown.map((model) => <li key={model.code}><ModelCard model={model} /></li>)}</Few>
    </>
  );
}
