'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import { removeArchivedRecordAction } from '@/lib/crm/actions';
import type { RemovableKind } from '@/lib/crm/remove-service';
import { ConfirmModal } from './ConfirmModal';

const BACK: Record<RemovableKind, string> = { clients: '/crm/clients', leads: '/crm/leads', inbound_requests: '/inbox' };

/** Shown only on archived records, so removing always takes two steps. */
export function RemoveRecord({ kind, id, name }: { kind: RemovableKind; id: string; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const remove = () => start(async () => {
    try {
      const result = await removeArchivedRecordAction(kind, id);
      if (result.success) { router.push(BACK[kind]); return; }
      setError(result.error.message);
    } catch { setError('Koneksi terputus. Muat ulang halaman dan periksa hasilnya sebelum mencoba lagi.'); }
    setOpen(false);
  });
  return (
    <>
      <Button type="button" variant="outline" size="sm" className="border-danger/40 text-danger hover:bg-danger/10" onClick={() => { setError(''); setOpen(true); }}><Trash2 aria-hidden="true" />Hapus permanen</Button>
      {error && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
      <ConfirmModal isOpen={open} title={`Hapus ${name}?`} description="Datanya hilang untuk selamanya dan tidak bisa dikembalikan." confirmLabel="Hapus permanen" variant="danger" isLoading={pending} onConfirm={remove} onCancel={() => setOpen(false)} />
    </>
  );
}
