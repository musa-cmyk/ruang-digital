'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@ruang-digital/ui/components/button';
import { createProjectAction } from '@/lib/projects/actions';
import { DEFAULT_STAGES } from '@/lib/projects/labels';
import { jakartaDate } from '@/lib/finance/format';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
interface Props { clients: Array<{ id: string; name: string }>; quotation?: { versionId: string; number: string; clientId: string; clientName: string; scope: string | null } }

export function NewProjectForm({ clients, quotation }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? '').trim() || null;
    setError('');
    start(async () => {
      try {
        const result = await createProjectAction({
          clientId: quotation?.clientId ?? text('client') ?? '', quotationVersionId: quotation?.versionId ?? null, name: text('name') ?? '', description: text('description'),
          startDate: text('start'), deadline: text('deadline'), stages: (text('stages') ?? '').split('\n').map((line) => line.trim()).filter(Boolean),
        });
        if (result.success) router.push(`/projects/${result.data}`); else setError(result.error.message);
      } catch { setError('Koneksi terputus. Periksa daftar proyek sebelum mencoba lagi.'); }
    });
  }
  return (
    <form onSubmit={submit} className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 sm:p-6">
      <label className="text-sm text-muted-foreground sm:col-span-2">Nama proyek<input autoFocus name="name" required maxLength={150} defaultValue={quotation ? `Proyek ${quotation.clientName}` : ''} placeholder="Website toko" className={field} /></label>
      {quotation
        ? <p className="text-sm text-muted-foreground sm:col-span-2">Klien <strong className="text-foreground">{quotation.clientName}</strong>, dari penawaran <strong className="text-foreground">{quotation.number}</strong></p>
        : <label className="text-sm text-muted-foreground sm:col-span-2">Klien<select name="client" required defaultValue="" className={field}><option value="">Pilih klien</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></label>}
      <label className="text-sm text-muted-foreground">Mulai<input name="start" type="date" defaultValue={jakartaDate()} className={field} /></label>
      <label className="text-sm text-muted-foreground">Tenggat (boleh kosong)<input name="deadline" type="date" className={field} /></label>
      <label className="text-sm text-muted-foreground sm:col-span-2">Tahap pekerjaan, satu baris satu tahap<textarea name="stages" rows={5} required defaultValue={DEFAULT_STAGES.join('\n')} className={field} /></label>
      <label className="text-sm text-muted-foreground sm:col-span-2">Catatan (boleh kosong)<textarea name="description" rows={3} maxLength={4000} defaultValue={quotation?.scope ?? ''} className={field} /></label>
      {error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p>}
      <div className="sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Membuat...' : 'Buat proyek'}</Button></div>
    </form>
  );
}
