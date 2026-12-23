'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@ruang-digital/ui/components/button';

interface Props { title: string; description: string; confirmLabel: string; pending: boolean; onConfirm: (reason: string) => void; onCancel: () => void }

/** Confirmation for corrections that stay in the history together with their reason. */
export function ReasonDialog({ title, description, confirmLabel, pending, onConfirm, onCancel }: Props) {
  const [reason, setReason] = useState('');
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !pending) onCancel(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pending, onCancel]);
  const submit = (event: FormEvent) => { event.preventDefault(); onConfirm(reason); };
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="reason-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-lg border border-border bg-surface p-6 shadow-2xl">
        <h3 id="reason-title" className="text-base font-semibold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
        <label className="block text-sm text-muted-foreground">Alasan
          <input autoFocus required minLength={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground" />
        </label>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={onCancel}>Kembali</Button>
          <Button type="submit" size="sm" disabled={pending} className="bg-danger text-white hover:bg-danger/90 dark:text-black">{pending ? 'Memproses...' : confirmLabel}</Button>
        </div>
      </form>
    </div>
  );
}
