'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { DraftingCompass } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import { startBriefAction } from '@/lib/briefs/actions';

/** Opens the design sheet of a message or lead, and makes it first when there is none. */
export function StartBrief({ kind, id }: { kind: 'inbox' | 'lead'; id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  return (
    <>
      <Button type="button" disabled={pending} onClick={() => { setError(''); start(async () => {
        try { const result = await startBriefAction({ kind, id }); if (result.success) router.push(`/sales/briefs/${result.data.id}`); else setError(result.error.message); }
        catch { setError('Koneksi terputus. Coba lagi.'); }
      }); }}><DraftingCompass aria-hidden="true" />{pending ? 'Membuka...' : 'Buat rancangan'}</Button>
      {error && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
    </>
  );
}
