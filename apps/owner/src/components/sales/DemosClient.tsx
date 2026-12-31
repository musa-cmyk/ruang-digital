'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Copy, ExternalLink, Images, MessageCircle, Trash2 } from 'lucide-react';
import { DEMO_MODELS, DEMO_MONTHS, findModel } from '@ruang-digital/business';
import type { CrmResult } from '@ruang-digital/types';
import { Button } from '@ruang-digital/ui/components/button';
import { useConfirm } from '@/components/crm/useConfirm';
import { MailNote } from '@/components/mails/MailNote';
import { deleteDemoAction, finishDemoAction, setDemoAction, showDemoAction } from '@/lib/demos/actions';
import type { Demo, DemoFile } from '@/lib/demos/service';
import { shortDate, whatsappNumber } from '@/lib/finance/format';
import type { MailState } from '@/lib/mails/service';

const SHOWN = 10;
const field = 'h-9 min-w-0 rounded-md border border-border bg-background px-2 text-sm text-foreground';

export function DemosClient({ items, files, mails, siteUrl }: { items: Demo[]; files: Record<string, DemoFile[]>; mails: MailState[]; siteUrl: string }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [models, setModels] = useState<Record<string, string>>({});
  const [pages, setPages] = useState<Record<string, { name: string; text: string }>>({});
  const [naming, setNaming] = useState<{ id: string; name: string } | null>(null);
  const [more, setMore] = useState(false);
  const run = (work: () => Promise<CrmResult<null>>, success: string) => {
    setMessage(null);
    start(async () => {
      try { const result = await work(); setMessage({ error: !result.success, text: result.success ? success : result.error.message }); if (result.success) { setNaming(null); router.refresh(); } }
      catch { setMessage({ error: true, text: 'Belum tersimpan. Periksa koneksi, lalu coba lagi.' }); }
    });
  };
  const over = (demo: Demo) => demo.status === 'CLOSED' || (demo.status === 'READY' && Date.parse(demo.expires_at!) <= Date.now());
  const waiting = items.filter((demo) => demo.status === 'WAITING'), liked = items.filter((demo) => demo.status === 'READY' && demo.choice && !demo.handled_at && !over(demo)), rest = items.filter((demo) => !waiting.includes(demo) && !liked.includes(demo));
  const page = (demo: Demo) => `${siteUrl}/demo/${demo.token}`;
  const says = (demo: Demo) => demo.choice ? `Halo ${demo.business}, senang demonya cocok. ${demo.choice === 'FREE' ? 'Supaya websitenya jadi, kirim daftar harga atau menu, foto, alamat, dan jam bukanya ya.' : 'Kita bahas isinya dulu ya, supaya harganya pas.'}\n\nDemonya: ${page(demo)}` : demo.status === 'WAITING' ? `Halo ${demo.business}, permintaan demonya sudah kami baca. ` : `Halo ${demo.business}, ini demo websitemu:\n${page(demo)}\n\nTautannya aktif sampai ${shortDate(demo.expires_at!)}.`;
  const chat = (demo: Demo) => `https://wa.me/${whatsappNumber(demo.phone)}?text=${encodeURIComponent(says(demo))}`;

  async function copy(demo: Demo) {
    const text = [`Buatkan demo khusus nomor ${demo.number} untuk Ruang Digital.`, `Nama usaha: ${demo.business}`, `Kota: ${demo.town}`, demo.model ? `Mulai dari model: ${demo.model}, ${findModel(demo.model)?.name}` : 'Model: kita yang pilihkan', `Cerita: ${demo.story}`, demo.refs && `Contoh yang disukai: ${demo.refs}`, files[demo.id]?.length ? `Foto dari klien: ${files[demo.id]!.map((file) => file.name).join(', ')} (kulampirkan)` : 'Foto: belum ada', 'Hasilnya satu berkas HTML utuh, supaya bisa kuunggah di menu Demo.'].filter(Boolean).join('\n');
    try { await navigator.clipboard.writeText(text); setMessage({ error: false, text: 'Tersalin. Tempel di obrolan Claude, sertakan fotonya kalau ada.' }); } catch { setMessage({ error: true, text: 'Tidak bisa menyalin otomatis. Tulis saja ke Claude: buatkan demo khusus nomor ' + demo.number }); }
  }
  const remove = async (demo: Demo) => { if (await ask({ title: `Hapus demo ${demo.business}?`, description: 'Demo, cerita, dan fotonya hilang dan tidak bisa dikembalikan. Tautannya mati.', confirmLabel: 'Hapus', variant: 'danger' })) run(() => deleteDemoAction(demo.id), 'Demo dihapus.'); };
  const close = async (demo: Demo) => { if (await ask({ title: `Tutup demo ${demo.business}?`, description: 'Tautannya langsung mati. Kamu bisa membukanya lagi kapan saja.', confirmLabel: 'Tutup' })) run(() => setDemoAction(demo.id, 'CLOSE'), 'Demo ditutup.'); };

  const row = (demo: Demo) => {
    const custom = demo.kind === 'CUSTOM', wait = demo.status === 'WAITING', gone = over(demo), chosen = pages[demo.id];
    return (
      <li key={demo.id} className="space-y-3 py-4 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1 basis-64 space-y-1">
            <p className="font-semibold text-foreground"><span translate="no">{demo.business}</span>, <span translate="no">{demo.town}</span></p>
            <p className="text-muted-foreground"><span>{demo.model ? `${demo.model}, ${findModel(demo.model)?.name ?? ''}` : 'Model belum dipilih'}</span>{custom && <>, <span>dibuatkan khusus</span></>}</p>
            {demo.choice && <p className={demo.handled_at ? 'text-muted-foreground' : 'font-medium text-success'}>{demo.choice === 'FREE' ? 'Cocok, pilih yang gratis' : 'Cocok, pilih yang berbayar'}</p>}
            <p className="text-muted-foreground"><span>{`Nomor ${demo.number}`}</span>, <span>{shortDate(demo.created_at)}</span>{!wait && <>, <span>{gone ? 'sudah tidak aktif' : `aktif sampai ${shortDate(demo.expires_at!)}`}</span>, <span>{`dibuka ${demo.visits} kali`}</span></>}</p>
            {!demo.may_show && <p className="text-muted-foreground">Tidak mengizinkan nama usahanya dipajang</p>}
            {demo.shown_as && <p className="text-info"><span>Dipajang sebagai</span> <span translate="no">{demo.shown_as}</span></p>}
            {!wait && !gone && <MailNote kind="DEMO" refId={demo.id} mail={mails.find((mail) => mail.ref_id === demo.id) ?? null} email={demo.email} />}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant={demo.choice && !demo.handled_at ? 'default' : 'outline'}><a href={chat(demo)} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />WhatsApp</a></Button>
            {demo.choice && !demo.handled_at && !gone && <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setDemoAction(demo.id, 'HANDLED'), 'Ditandai sudah dihubungi.')}><Check aria-hidden="true" />Sudah kuhubungi</Button>}
            {!wait && !gone && <Button asChild size="sm" variant="outline"><a href={page(demo)} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Buka</a></Button>}
            {!wait && (demo.shown_as ? <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => showDemoAction(demo.id, null), 'Tidak dipajang lagi.')}>Turunkan</Button> : <Button size="sm" variant="outline" onClick={() => setNaming({ id: demo.id, name: demo.may_show ? demo.business : '' })}><Images aria-hidden="true" />Pajang</Button>)}
            {!wait && <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setDemoAction(demo.id, 'EXTEND'), `Ditambah ${DEMO_MONTHS} bulan.`)}>{gone ? 'Buka lagi' : `Tambah ${DEMO_MONTHS} bulan`}</Button>}
            {!wait && !gone && <Button size="sm" variant="ghost" disabled={pending} onClick={() => void close(demo)}>Tutup</Button>}
            <Button size="sm" variant="ghost" className="text-danger" disabled={pending} aria-label={`Hapus demo ${demo.business}`} onClick={() => void remove(demo)}><Trash2 aria-hidden="true" /></Button>
          </div>
        </div>
        {naming?.id === demo.id && <form className="flex flex-wrap items-end gap-2 rounded-md bg-surface-elevated p-3" onSubmit={(event) => { event.preventDefault(); run(() => showDemoAction(demo.id, naming.name), 'Dipajang. Tampil di situs dalam beberapa menit.'); }}>
          <label className="grid min-w-0 flex-1 basis-56 gap-1 text-muted-foreground"><span>{demo.may_show ? 'Nama yang tampil di situs' : 'Orangnya tidak mengizinkan. Tulis nama karangan.'}</span><input className={field} value={naming.name} maxLength={28} autoFocus onChange={(event) => setNaming({ id: demo.id, name: event.target.value })} /></label>
          <Button size="sm" type="submit" disabled={pending || naming.name.trim().length < 2}>Pajang</Button><Button size="sm" type="button" variant="ghost" onClick={() => setNaming(null)}>Batal</Button>
        </form>}
        {custom && (wait || demo.story) && <details open={wait} className="rounded-md bg-surface-elevated p-3">
          <summary className="cursor-pointer font-medium text-foreground">{wait ? 'Permintaannya' : 'Lihat permintaannya'}</summary>
          <div className="mt-2 space-y-3">
            <p translate="no" className="whitespace-pre-wrap break-words text-foreground">{demo.story}</p>
            {demo.refs && <p className="whitespace-pre-wrap break-words text-muted-foreground"><span>Contoh yang disukai:</span> <span translate="no">{demo.refs}</span></p>}
            {(files[demo.id]?.length ?? 0) > 0 && <ul className="flex flex-wrap gap-2">{files[demo.id]!.map((file) => <li key={file.name}>{file.link ? <a href={file.link} translate="no" className="font-medium text-accent-text hover:underline">{file.name}</a> : <span translate="no">{file.name}</span>}</li>)}</ul>}
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <Button size="sm" variant="outline" onClick={() => void copy(demo)}><Copy aria-hidden="true" />Salin untuk Claude</Button>
              <label className="sr-only" htmlFor={`model-${demo.id}`}>Model dasarnya</label>
              <select id={`model-${demo.id}`} className={field} value={models[demo.id] ?? demo.model ?? ''} onChange={(event) => setModels({ ...models, [demo.id]: event.target.value })}><option value="">Tanpa model</option>{DEMO_MODELS.map((model) => <option key={model.code} value={model.code}>{`${model.code}, ${model.name}`}</option>)}</select>
              <label className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-background px-3 font-medium text-foreground focus-within:ring-2 focus-within:ring-ring">{chosen ? <span translate="no" className="max-w-40 truncate">{chosen.name}</span> : <span>Unggah halaman HTML</span>}<input type="file" accept=".html,text/html" className="sr-only" onChange={(event) => { const file = event.currentTarget.files?.[0]; if (!file) return; void file.text().then((text) => setPages((now) => ({ ...now, [demo.id]: { name: file.name, text } }))); }} /></label>
              <Button size="sm" disabled={pending || !(chosen || (models[demo.id] ?? demo.model))} onClick={() => run(() => finishDemoAction(demo.id, models[demo.id] ?? demo.model ?? '', chosen?.text ?? ''), 'Demonya sudah jadi. Tautannya dikirim lewat email.')}>{wait ? 'Demo sudah jadi' : 'Ganti demonya'}</Button>
            </div>
          </div>
        </details>}
      </li>
    );
  };
  const group = (title: string, rows: Demo[], all = true) => rows.length > 0 && <section className="rounded-lg border border-border bg-surface p-4 sm:p-5"><h2 className="font-semibold text-foreground">{title}</h2><ul className="divide-y divide-border/70">{(all ? rows : rows.slice(0, SHOWN)).map(row)}</ul>{!all && rows.length > SHOWN && <Button size="sm" variant="ghost" onClick={() => setMore(true)}>{`Tampilkan ${rows.length - SHOWN} lagi`}</Button>}</section>;

  return (
    <>
      {dialog}
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}
      {items.length === 0 && <p className="rounded-lg border border-dashed border-border bg-surface p-6 text-sm text-muted-foreground">Belum ada demo. Begitu ada yang membuat di situs, demonya muncul di sini.</p>}
      {group('Cocok, tunggu kabarmu', liked)}
      {group('Minta dibuatkan khusus', waiting)}
      {group('Semua demo', rest, more)}
    </>
  );
}
