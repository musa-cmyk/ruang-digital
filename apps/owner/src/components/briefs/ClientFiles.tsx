'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Trash2 } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import { useConfirm } from '@/components/crm/useConfirm';
import { deleteClientFileAction } from '@/lib/briefs/actions';
import type { ClientFile } from '@/lib/briefs/service';

const size = (bytes: number) => (bytes >= 1_048_576 ? `${(bytes / 1_048_576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/** Files the client sent along with the form. */
export function ClientFiles({ briefId, files, by }: { briefId: string; files: ClientFile[] | null; by: 'upload' | 'whatsapp' | 'none' | null }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  if (files?.length === 0 && by !== 'whatsapp') return null;
  const remove = async (file: ClientFile) => {
    if (!(await ask({ title: `Hapus ${file.name}?`, description: 'Berkasnya hilang dan tidak bisa dikembalikan.', confirmLabel: 'Hapus', variant: 'danger' }))) return;
    setError('');
    start(async () => {
      const result = await deleteClientFileAction(briefId, file.path).catch(() => null);
      if (result?.success) router.refresh(); else setError(result ? result.error.message : 'Koneksi terputus. Coba lagi.');
    });
  };
  return (
    <section className="space-y-3 rounded-lg border border-border bg-surface p-4 sm:p-5">
      {dialog}
      <h2 className="font-semibold text-foreground">Berkas dari klien</h2>
      {by === 'whatsapp' && <p className="text-sm text-muted-foreground">Klien memilih mengirim berkasnya lewat WhatsApp.</p>}
      {files === null && <p role="alert" className="text-sm text-danger">Daftar berkas belum bisa dimuat. Coba muat ulang halaman.</p>}
      {files && files.length > 0 && <><p className="text-sm text-muted-foreground">Berkas ini datang dari luar. Buka hanya yang kamu kenali.</p><ul className="divide-y divide-border">{files.map((file) => (
        <li key={file.path} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
          <span className="min-w-0 break-all text-foreground">{file.name} <span className="text-muted-foreground">{size(file.size)}</span></span>
          <span className="flex gap-2">
            {file.link && <Button asChild size="sm" variant="outline"><a href={file.link}><Download aria-hidden="true" />Unduh</a></Button>}
            <Button size="sm" variant="outline" className="text-danger" disabled={pending} aria-label={`Hapus ${file.name}`} onClick={() => remove(file)}><Trash2 aria-hidden="true" /></Button>
          </span>
        </li>
      ))}</ul></>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </section>
  );
}
