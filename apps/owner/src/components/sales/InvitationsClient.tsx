'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ExternalLink, Eye, EyeOff, Trash2 } from 'lucide-react';
import { planOf, rupiah } from '@ruang-digital/business';
import type { CrmResult } from '@ruang-digital/types';
import { Button } from '@ruang-digital/ui/components/button';
import { useConfirm } from '@/components/crm/useConfirm';
import { activateInvitationAction, deleteInvitationAction, hideInvitationAction } from '@/lib/invitations/actions';
import type { Invitation } from '@/lib/invitations/service';

const date = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));

export function InvitationsClient({ items, siteUrl }: { items: Invitation[]; siteUrl: string }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const run = (work: () => Promise<CrmResult<null>>, success: string) => {
    setMessage(null);
    start(async () => {
      try { const result = await work(); setMessage({ error: !result.success, text: result.success ? success : result.error.message }); if (result.success) router.refresh(); }
      catch { setMessage({ error: true, text: 'Belum tersimpan. Periksa koneksi, lalu coba lagi.' }); }
    });
  };
  const waits = (item: Invitation) => item.wanted !== item.plan && !item.is_hidden;
  const waiting = items.filter(waits);
  const others = items.filter((item) => !waits(item));

  async function activate(item: Invitation) {
    const plan = planOf(item.wanted)!;
    if (await ask({ title: `Uang ${rupiah(item.price ?? plan.price)} sudah masuk?`, description: `U-${item.number}, ${item.title}. Undangannya langsung tayang ${plan.life}, dan uangnya dicatat di Arus kas.`, confirmLabel: 'Sudah, tayangkan' })) run(() => activateInvitationAction(item.id), `U-${item.number} sudah tayang.`);
  }
  async function hide(item: Invitation) {
    if (item.is_hidden || (await ask({ title: `Tutup undangan ${item.title}?`, description: 'Tamu tidak bisa membukanya lagi. Kamu bisa membukanya kembali kapan saja.', confirmLabel: 'Tutup' }))) run(() => hideInvitationAction(item.id, !item.is_hidden), item.is_hidden ? 'Undangan dibuka lagi.' : 'Undangan ditutup.');
  }
  async function remove(item: Invitation) {
    if (await ask({ title: `Hapus undangan ${item.title}?`, description: 'Isi dan tautannya hilang selamanya.', confirmLabel: 'Hapus', variant: 'danger' })) run(() => deleteInvitationAction(item.id), 'Undangan dihapus.');
  }

  const list = (rows: Invitation[]) => (
    <ul className="divide-y divide-border/70">{rows.map((item) => {
      const ended = item.expires_at !== null && new Date(item.expires_at) < new Date();
      const status = item.is_hidden ? 'Ditutup' : ended ? 'Sudah berakhir' : item.plan ? `Tayang sampai ${date(item.expires_at!)}` : 'Belum tayang';
      return (
        <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0 flex-1 basis-64 text-sm">
            <p className="font-medium text-foreground"><span translate="no">{item.title}</span></p>
            <p className="mt-1 text-muted-foreground"><span translate="no">{`U-${item.number}`}</span>, <span>{waits(item) ? `${planOf(item.plan)?.name ?? 'Baru'} ke ${planOf(item.wanted)?.name}` : planOf(item.plan)?.name}</span>, <span>{status}</span></p>
            {item.date && <p className="mt-1 text-muted-foreground">{`Acaranya ${date(`${item.date}T05:00:00Z`)}`}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {waits(item) && <Button size="sm" disabled={pending} onClick={() => activate(item)}><Check aria-hidden="true" />Sudah bayar</Button>}
            {item.plan && !item.is_hidden && !ended && <Button asChild size="sm" variant="outline"><a href={`${siteUrl}/undangan/${item.slug}`} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Lihat</a></Button>}
            {item.plan && !ended && <Button size="sm" variant="outline" disabled={pending} onClick={() => hide(item)}>{item.is_hidden ? <><Eye aria-hidden="true" />Buka lagi</> : <><EyeOff aria-hidden="true" />Tutup</>}</Button>}
            <Button size="sm" variant="ghost" className="text-danger" disabled={pending} onClick={() => remove(item)} aria-label={`Hapus undangan U-${item.number}`}><Trash2 aria-hidden="true" /></Button>
          </div>
        </li>
      );
    })}</ul>
  );
  return (
    <div className="space-y-6">
      {dialog}
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}
      <Button asChild variant="outline"><a href={`${siteUrl}/undangan/buat`} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Buka halaman pembuatnya</a></Button>
      {waiting.length > 0 && <section className="rounded-lg border border-border bg-surface p-4 sm:p-5"><h2 className="font-semibold text-foreground">Menunggu pembayaran</h2>{list(waiting)}</section>}
      <section className="rounded-lg border border-border bg-surface p-4 sm:p-5">
        <h2 className="font-semibold text-foreground">Semua undangan</h2>
        {others.length > 0 ? list(others) : <p className="mt-2 text-sm text-muted-foreground">Belum ada undangan yang tayang.</p>}
      </section>
    </div>
  );
}
