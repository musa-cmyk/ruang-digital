'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CLIENT_STATUS } from '@ruang-digital/business';
import { Button } from '@ruang-digital/ui/components/button';
import type { ProjectOverview } from '@ruang-digital/types';
import { isClosed } from '@/lib/projects/labels';
import { connectRequestAction, saveClientNoteAction } from '@/lib/tracking/actions';
import type { ProjectTracking } from '@/lib/tracking/service';
import { TrackingLink } from './TrackingLink';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';

export function ProjectTrackingPanel({ project, tracking, siteUrl }: { project: ProjectOverview; tracking: ProjectTracking; siteUrl: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState(tracking.note ?? '');
  const [said, setSaid] = useState<{ error: boolean; text: string } | null>(null);
  const locked = isClosed(project.status);
  const status = CLIENT_STATUS[project.status]!;
  const run = (work: () => ReturnType<typeof saveClientNoteAction>, done: string) => start(async () => {
    try { const result = await work(); setSaid(result.success ? { error: false, text: done } : { error: true, text: result.error.message }); if (result.success) router.refresh(); }
    catch { setSaid({ error: true, text: 'Koneksi terputus. Muat ulang halaman, lalu periksa hasilnya.' }); }
  });
  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-5 sm:p-6">
      <div>
        <h2 className="font-semibold text-foreground">Yang dilihat klien</h2>
        <p className="mt-1 text-sm text-muted-foreground">Klien membaca status, persentase, nama tahap, dan pesan di bawah. Tugas, alasan status, dan catatanmu tidak ikut tampil.</p>
        <p className="mt-2 text-sm text-foreground"><strong className="font-semibold">{status.label}</strong><span>{`, ${project.progress}%`}</span></p>
      </div>
      <TrackingLink siteUrl={siteUrl} token={tracking.token} phone={tracking.phone} message={`Halo ${tracking.clientName}, kabar pesanan ${project.name}: ${status.label.toLowerCase()}, ${project.progress}%.${tracking.note ? `\n${tracking.note}` : ''}\n\nPantau di sini:`} />
      {!locked && (
        <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
          <form onSubmit={(event) => { event.preventDefault(); run(() => saveClientNoteAction(project.id, note), 'Pesan untuk klien tersimpan.'); }}>
            <label className="text-sm text-muted-foreground">Pesan untuk klien (boleh kosong)<textarea rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Contoh: Halaman depan sudah jadi, minggu ini mengerjakan daftar barang." className={field} /></label>
            <Button type="submit" size="sm" className="mt-2" disabled={pending || note.trim() === (tracking.note ?? '')}>Simpan pesan</Button>
          </form>
          <div>
            <label className="text-sm text-muted-foreground">Berasal dari permintaan di situs<select value={tracking.requestId ?? ''} disabled={pending} onChange={(event) => { const id = event.target.value; run(() => connectRequestAction(project.id, id || null), id ? 'Permintaan terhubung. Tautan yang sudah dipegang klien sekarang menampilkan proyek ini.' : 'Hubungan dilepas.'); }} className={field}><option value="">Tidak ada</option>{tracking.requests.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
            <p className="mt-1 text-sm text-muted-foreground">Biasanya terisi sendiri. Kalau terhubung, tautan yang diterima klien setelah mengirim form tetap berlaku.</p>
          </div>
        </div>
      )}
      {said && <p role={said.error ? 'alert' : 'status'} className={`text-sm ${said.error ? 'text-danger' : 'text-success'}`}>{said.text}</p>}
    </section>
  );
}
