'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, ExternalLink, Eye, EyeOff, MessageCircle, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { CHARACTERS, TESTIMONIAL_LIMITS, plainQuote, type CharacterId, type TestimonialInput } from '@ruang-digital/business';
import { Button } from '@ruang-digital/ui/components/button';
import { Character } from '@ruang-digital/ui/components/character';
import type { CrmResult, TestimonialRead } from '@ruang-digital/types';
import { useConfirm } from '@/components/crm/useConfirm';
import { shortDate, testimonialLink, whatsappNumber } from '@/lib/finance/format';
import { deleteTestimonialAction, publishTestimonialAction, requestTestimonialAction, saveTestimonialAction } from '@/lib/testimonials/actions';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
interface WorkOption { id: string; title: string; project_id: string | null }
type Open = 'ask' | 'write' | { id: string } | null;

export function TestimonialsClient({ items, clients, works, project, siteUrl }: { items: TestimonialRead[]; clients: Array<{ name: string; phone: string | null }>; works: WorkOption[]; project: { id: string; name: string; client: string } | null; siteUrl: string }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState<Open>(project ? 'ask' : null);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);

  function run(work: () => Promise<CrmResult<null>>, success: string, after?: () => void) {
    setMessage(null);
    start(async () => {
      try {
        const result = await work();
        setMessage({ error: !result.success, text: result.success ? success : result.error.message });
        if (result.success) { after?.(); router.refresh(); }
      } catch { setMessage({ error: true, text: 'Data belum terkirim. Periksa koneksi, lalu coba lagi.' }); }
    });
  }

  function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    run(() => requestTestimonialAction(String(data.get('recipient') ?? ''), project?.id ?? null, String(data.get('work') ?? '') || null), 'Tautannya siap. Kirim lewat WhatsApp dari daftar di bawah.', () => setOpen(null));
  }
  const save = (id: string | null) => (input: TestimonialInput, allowed: boolean, workId: string | null) => run(() => saveTestimonialAction(id, input, allowed, workId), 'Tersimpan.', () => setOpen(null));

  async function publish(item: TestimonialRead) {
    if (!item.is_published && !(await ask({ title: `Tampilkan testimoni ${item.author_name} di situs?`, description: 'Semua orang bisa membaca nama, usaha, dan kalimatnya. Kamu bisa menyembunyikannya lagi kapan saja.', confirmLabel: 'Tampilkan' }))) return;
    run(() => publishTestimonialAction(item.id, !item.is_published), item.is_published ? 'Disembunyikan. Hilang dari situs dalam beberapa menit.' : 'Ditampilkan. Muncul di beranda situs paling lama 5 menit lagi.');
  }
  async function remove(item: TestimonialRead) {
    if (!(await ask({ title: item.quote ? 'Hapus testimoni ini?' : 'Batalkan permintaan ini?', description: item.quote ? `Dari ${item.author_name}. Tidak bisa dikembalikan.` : `Tautan untuk ${item.recipient_name} tidak bisa dipakai lagi.`, confirmLabel: 'Hapus', variant: 'danger' }))) return;
    run(() => deleteTestimonialAction(item.id), 'Dihapus.');
  }
  async function copy(item: TestimonialRead) {
    try { await navigator.clipboard.writeText(testimonialLink(item.public_token)); setMessage({ error: false, text: `Tautan untuk ${item.recipient_name} disalin.` }); } catch { setMessage({ error: true, text: `Belum bisa menyalin. Tautannya: ${testimonialLink(item.public_token)}` }); }
  }
  const chat = (item: TestimonialRead) => {
    const phone = whatsappNumber(clients.find((client) => client.name === item.recipient_name)?.phone);
    return `https://wa.me/${phone}?text=${encodeURIComponent(`Halo ${item.recipient_name}, terima kasih sudah memakai jasa Ruang Digital. Boleh minta satu dua kalimat tentang hasilnya? Tulis di sini, tidak sampai dua menit: ${testimonialLink(item.public_token)}`)}`;
  };

  const waiting = items.filter((item) => !item.quote);
  const fresh = (item: TestimonialRead) => Number(item.source !== 'OWNER' && !item.published_at);
  const written = items.filter((item) => item.quote).sort((a, b) => fresh(b) - fresh(a));
  return (
    <div className="space-y-6">
      {dialog}
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={() => setOpen('ask')}><Send aria-hidden="true" />Minta ke klien</Button>
        <Button variant="outline" disabled={pending} onClick={() => setOpen('write')}><Plus aria-hidden="true" />Tulis sendiri</Button>
        <Button asChild variant="outline"><a href={`${siteUrl}/#kata-pelanggan`} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Lihat di situs</a></Button>
      </div>
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}
      {open === 'ask' && (
        <form onSubmit={request} className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:p-5">
          <label className="text-sm text-muted-foreground">Minta ke siapa<input autoFocus name="recipient" required maxLength={100} list="daftar-klien" defaultValue={project?.client} className={field} /></label>
          {project && <p className="text-sm text-foreground">Untuk proyek {project.name}.</p>}
          <WorkSelect works={works} selected={works.find((work) => project && work.project_id === project.id)?.id} />
          <datalist id="daftar-klien">{clients.map((client) => <option key={client.name} value={client.name} />)}</datalist>
          <p className="text-sm text-muted-foreground">Klien mendapat tautan untuk menulis kalimatnya dan memilih karakternya sendiri. Tidak ada yang tampil di situs sebelum kamu setujui.</p>
          <div className="flex gap-2"><Button type="submit" disabled={pending}>Buat tautan</Button><Button type="button" variant="outline" onClick={() => setOpen(null)}>Batal</Button></div>
        </form>
      )}
      {open === 'write' && <WriteForm works={works} pending={pending} onSave={save(null)} onCancel={() => setOpen(null)} />}

      {waiting.length > 0 && (
        <section>
          <h2 className="font-semibold text-foreground">Menunggu ditulis klien</h2>
          <ul className="mt-2 divide-y divide-border rounded-lg border border-border bg-surface">
            {waiting.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm"><span className="block font-semibold text-foreground">{item.recipient_name}</span><span className="text-muted-foreground">Tautan dibuat {shortDate(item.created_at)}</span></span>
                <span className="flex flex-wrap gap-2">
                  <Button asChild size="sm"><a href={chat(item)} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />Kirim lewat WhatsApp</a></Button>
                  <Button size="sm" variant="outline" onClick={() => copy(item)}><Copy aria-hidden="true" />Salin tautan</Button>
                  <Button size="sm" variant="ghost" className="text-danger" disabled={pending} onClick={() => remove(item)}><Trash2 aria-hidden="true" />Batalkan</Button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {items.length === 0 && !open && <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Belum ada testimoni. Pengunjung juga bisa menulis lewat tombol Beri ulasan di situs, dan kirimannya masuk ke sini dulu.</p>}
      <ul className="grid gap-4 md:grid-cols-2">
        {written.map((item) => {
          const editing = typeof open === 'object' && open?.id === item.id;
          return (
            <li key={item.id} className={editing ? 'md:col-span-2' : 'flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 sm:p-5'}>
              {editing ? <WriteForm item={item} works={works} pending={pending} onSave={save(item.id)} onCancel={() => setOpen(null)} /> : (
                <>
                  <div className="flex items-center gap-3">
                    <Character id={item.avatar} className="size-12 shrink-0" />
                    <div className="min-w-0 flex-1 text-sm"><h2 className="font-semibold text-foreground">{item.author_name}</h2><p className="text-muted-foreground">{item.author_role}</p></div>
                    <span className={`shrink-0 text-sm font-medium ${item.is_published ? 'text-success' : 'text-muted-foreground'}`}>{item.is_published ? 'Tampil di situs' : item.source !== 'OWNER' && !item.published_at ? 'Perlu kamu periksa' : 'Belum tampil'}</span>
                  </div>
                  <blockquote className="flex-1 text-sm text-foreground">“{item.quote}”</blockquote>
                  {item.source === 'VISITOR' && <p className="text-sm text-foreground">Yang dipakai: {item.about}{!item.published_at && <span className="block text-warning">Dari pengunjung umum. Pastikan orangnya memang pernah memakai karyamu.</span>}</p>}
                  <p className="text-sm text-muted-foreground">{works.find((work) => work.id === item.portfolio_item_id)?.title ? `Tampil juga di karya ${works.find((work) => work.id === item.portfolio_item_id)!.title}` : 'Belum dikaitkan ke karya'}</p>
                  <p className="text-sm text-muted-foreground">{item.source === 'VISITOR' && item.submitted_at ? `Dikirim lewat situs, ${shortDate(item.submitted_at)}` : item.source === 'CLIENT' && item.submitted_at ? `Ditulis klien sendiri, ${shortDate(item.submitted_at)}` : item.allowed ? 'Kamu yang menuliskan, dengan izinnya' : 'Belum ada izin dari orangnya'}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant={item.is_published ? 'outline' : 'default'} disabled={pending || (!item.is_published && !item.allowed)} onClick={() => publish(item)}>{item.is_published ? <><EyeOff aria-hidden="true" />Sembunyikan</> : <><Eye aria-hidden="true" />Tampilkan di situs</>}</Button>
                    <Button size="sm" variant="outline" disabled={pending} onClick={() => setOpen({ id: item.id })}><Pencil aria-hidden="true" />{item.source === 'OWNER' ? 'Ubah' : 'Karya dan karakter'}</Button>
                    <Button size="sm" variant="ghost" className="text-danger" disabled={pending} onClick={() => remove(item)}><Trash2 aria-hidden="true" />Hapus</Button>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function WorkSelect({ works, selected }: { works: WorkOption[]; selected?: string | null }) {
  return <label className="block text-sm text-muted-foreground">Karya yang dipakai (boleh kosong)<select name="work" defaultValue={selected ?? ''} className={field}><option value="">Belum dikaitkan</option>{works.map((work) => <option key={work.id} value={work.id}>{work.title}</option>)}</select></label>;
}

function WriteForm({ item, works, pending, onSave, onCancel }: { item?: TestimonialRead; pending: boolean; works: WorkOption[]; onSave: (input: TestimonialInput, allowed: boolean, workId: string | null) => void; onCancel: () => void }) {
  const locked = item !== undefined && item.source !== 'OWNER';
  const [quote, setQuote] = useState(item?.quote ?? '');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? '');
    const avatar = text('avatar') as CharacterId;
    const workId = text('work') || null;
    if (locked && item) onSave({ name: item.author_name ?? '', role: item.author_role ?? '', quote: item.quote ?? '', avatar }, item.allowed, workId);
    else onSave({ name: text('name'), role: text('role'), quote, avatar }, data.get('allowed') === 'on', workId);
  }
  return (
    <form onSubmit={submit} className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 sm:p-5">
      {locked ? <p className="text-sm text-foreground sm:col-span-2">“{item?.quote}”<span className="mt-1 block text-muted-foreground">Kalimat ini ditulis {item?.author_name} sendiri, jadi tidak bisa diubah.</span></p> : (
        <>
          <label className="text-sm text-muted-foreground">Nama<input autoFocus name="name" required minLength={2} maxLength={TESTIMONIAL_LIMITS.name} defaultValue={item?.author_name ?? ''} className={field} /></label>
          <label className="text-sm text-muted-foreground">Usaha atau pekerjaan (boleh kosong)<input name="role" maxLength={TESTIMONIAL_LIMITS.role} defaultValue={item?.author_role ?? ''} className={field} /></label>
          <div className="text-sm text-muted-foreground sm:col-span-2">
            <label>Kalimat aslinya, tanpa tanda petik<textarea name="quote" required rows={3} minLength={TESTIMONIAL_LIMITS.quoteMin} maxLength={TESTIMONIAL_LIMITS.quoteMax} value={quote} onChange={(event) => setQuote(event.target.value)} className={field} /></label>
            {plainQuote(quote) && <p className="mt-2">Di situs: <span className="text-foreground">“{plainQuote(quote)}”</span></p>}
          </div>
        </>
      )}
      <div className="sm:col-span-2"><WorkSelect works={works} selected={item?.portfolio_item_id} /></div>
      <fieldset className="sm:col-span-2"><legend className="text-sm text-muted-foreground">Karakter</legend>
        <div className="mt-2 flex flex-wrap gap-2">{Object.entries(CHARACTERS).map(([id, label]) => (
          <label key={id} className="cursor-pointer rounded-full p-1 has-checked:ring-2 has-checked:ring-primary has-focus-visible:outline-2 has-focus-visible:outline-ring"><input type="radio" name="avatar" value={id} defaultChecked={(item?.avatar ?? 'pria') === id} className="sr-only" /><Character id={id} className="size-14" /><span className="sr-only">{label}</span></label>
        ))}</div>
      </fieldset>
      {!locked && <label className="flex items-start gap-3 text-sm text-foreground sm:col-span-2"><input name="allowed" type="checkbox" defaultChecked={item?.allowed} className="mt-0.5 size-5 shrink-0 accent-primary" />Ini benar ucapannya, dan orangnya mengizinkan nama serta kalimatnya ditampilkan untuk umum.</label>}
      <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan'}</Button><Button type="button" variant="outline" disabled={pending} onClick={onCancel}>Batal</Button></div>
    </form>
  );
}
