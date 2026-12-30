'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ChevronRight, Copy, Plus } from 'lucide-react';
import { WHATSAPP_FORM } from '@ruang-digital/business';
import { Button } from '@ruang-digital/ui/components/button';
import type { BriefRead } from '@ruang-digital/types';
import { startBriefAction } from '@/lib/briefs/actions';
import { BRIEF_SERVICES, BRIEF_STATUS, briefCode, openQuestions } from '@/lib/briefs/questions';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';

export function BriefList({ briefs, clients }: { briefs: BriefRead[]; clients: Array<{ id: string; name: string }> }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const open = briefs.filter((brief) => !['OFFERED', 'DROPPED'].includes(brief.status));
  const closed = briefs.filter((brief) => ['OFFERED', 'DROPPED'].includes(brief.status));
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    setError('');
    start(async () => {
      try {
        const result = await startBriefAction({ kind: 'new', title: value('title'), service: value('service'), clientId: value('client') || null, story: value('story') });
        if (result.success) router.push(`/sales/briefs/${result.data.id}`); else setError(result.error.message);
      } catch { setError('Koneksi terputus. Muat ulang halaman sebelum mencoba lagi.'); }
    });
  }
  const row = (brief: BriefRead) => {
    const left = openQuestions(brief.service, brief.answers).length;
    return (
      <li key={brief.id}><Link href={`/sales/briefs/${brief.id}`} className="flex items-center gap-3 px-4 py-3.5 text-sm hover:bg-surface-elevated sm:px-5">
        <span className="min-w-0 flex-1"><span className="block font-semibold text-foreground">{briefCode(brief.number)}, {brief.title}</span>
          <span className="block text-muted-foreground">{BRIEF_SERVICES[brief.service] ?? brief.service}. {brief.outline ? 'Garis besar sudah ada' : 'Belum ada garis besar'}{left > 0 && `, ${left} hal belum terjawab`}</span></span>
        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium ${BRIEF_STATUS[brief.status].tone}`}>{BRIEF_STATUS[brief.status].label}</span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link></li>
    );
  };
  return (
    <section className="space-y-4">
      {!adding && <div className="flex flex-wrap gap-2"><Button onClick={() => setAdding(true)}><Plus aria-hidden="true" />Buat rancangan</Button>
        <Button variant="outline" onClick={() => navigator.clipboard.writeText(WHATSAPP_FORM).then(() => { setCopied(true); setError(''); }, () => setError('Belum tersalin. Coba tekan sekali lagi.'))}>{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copied ? 'Tersalin' : 'Salin formulir WhatsApp'}</Button></div>}
      {error && <p role="alert" className="rounded-md border border-danger/40 p-3 text-sm text-danger">{error}</p>}
      {adding && (
        <form onSubmit={submit} className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 sm:p-5">
          <label className="text-sm text-muted-foreground sm:col-span-2">Mau dibuatkan apa<input autoFocus name="title" required minLength={2} maxLength={160} placeholder="Contoh: Aplikasi pesanan katering Bu Rina" className={field} /></label>
          <label className="text-sm text-muted-foreground">Jenis<select name="service" className={field}>{Object.entries(BRIEF_SERVICES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="text-sm text-muted-foreground">Klien (boleh kosong)<select name="client" className={field}><option value="">Belum jadi klien</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></label>
          <label className="text-sm text-muted-foreground sm:col-span-2">Cerita klien<textarea name="story" rows={5} maxLength={8000} placeholder="Tempel pesan WhatsApp dari klien apa adanya" className={field} /></label>
          <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Membuat...' : 'Buat'}</Button><Button type="button" variant="outline" disabled={pending} onClick={() => setAdding(false)}>Batal</Button></div>
        </form>
      )}
      {open.length > 0 ? <ul className="divide-y divide-border rounded-lg border border-border bg-surface">{open.map(row)}</ul>
        : <p className="rounded-lg border border-dashed border-border bg-surface p-6 text-sm text-muted-foreground">{briefs.length === 0 ? 'Belum ada rancangan. Buka sebuah pesan di Pesan masuk lalu tekan "Buat rancangan", atau mulai dari tombol di atas.' : 'Tidak ada rancangan yang sedang berjalan.'}</p>}
      {closed.length > 0 && <details className="rounded-lg border border-border bg-surface text-sm"><summary className="cursor-pointer px-4 py-3 font-semibold text-foreground sm:px-5">Sudah ditawarkan atau tidak jadi ({closed.length})</summary><ul className="divide-y divide-border border-t border-border">{closed.map(row)}</ul></details>}
    </section>
  );
}
