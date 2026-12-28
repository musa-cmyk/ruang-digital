'use client';

import { useEffect, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ExternalLink, Eye, EyeOff, ImageIcon, Pencil, Plus, RotateCcw, Star, ThumbsDown, ThumbsUp, Trash2 } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import type { CrmResult, PortfolioCategory } from '@ruang-digital/types';
import { useConfirm } from '@/components/crm/useConfirm';
import { deleteFeedbackAction, setFeedbackStatusAction, deletePortfolioAction, featurePortfolioAction, publishPortfolioAction, savePortfolioAction } from '@/lib/portfolio/actions';
import { removePicture, uploadPicture } from '@/lib/portfolio/image';
import type { WorkFeedback, WorkScore } from '@/lib/portfolio/opinions';
import type { PortfolioInput, PortfolioItem } from '@/lib/portfolio/service';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
const CATEGORY: Record<PortfolioCategory, string> = { website: 'Website', kasir: 'Aplikasi kasir dan toko', sekolah: 'Aplikasi sekolah', template: 'Template dan produk digital', android: 'Aplikasi Android' };
interface Finished { id: string; name: string }
type Editing = { item: PortfolioItem } | { project: Finished | null } | null;

export function PortfolioClient({ items, finished, startWith, siteUrl, opinions }: { opinions: { scores: Record<string, WorkScore>; feedback: WorkFeedback[] } | null; items: PortfolioItem[]; finished: Finished[]; startWith: string | null; siteUrl: string }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<Editing>(() => { const project = finished.find((row) => row.id === startWith); return project ? { project } : null; });
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);

  function run(work: () => Promise<CrmResult<null>>, success: string, after?: () => void) {
    setMessage(null);
    start(async () => {
      try {
        const result = await work();
        setMessage({ error: !result.success, text: result.success ? success : result.error.message });
        if (result.success) { after?.(); router.refresh(); }
      } catch { setMessage({ error: true, text: 'Gambar atau data belum terkirim. Periksa koneksi, lalu coba lagi.' }); }
    });
  }

  function save(input: PortfolioInput, picture: File | null, phone: File | null) {
    const current = editing && 'item' in editing ? editing.item : null;
    run(async () => {
      const imagePath = picture ? await uploadPicture(picture) : input.imagePath;
      const phoneImagePath = phone ? await uploadPicture(phone) : input.phoneImagePath;
      const result = await savePortfolioAction(current?.id ?? null, { ...input, imagePath, phoneImagePath });
      const unused = result.success ? [current?.image_path !== imagePath && current?.image_path, current?.phone_image_path !== phoneImagePath && current?.phone_image_path] : [picture && imagePath, phone && phoneImagePath];
      for (const path of unused) if (path) await removePicture(path);
      return result;
    }, current?.is_published ? 'Tersimpan. Situs ikut berubah dalam beberapa menit.' : 'Tersimpan, tapi belum tampil di situs. Klik Tampilkan di situs kalau sudah siap.', () => setEditing(null));
  }

  async function publish(item: PortfolioItem) {
    if (!item.is_published && !(await ask({ title: `Tampilkan ${item.title} di situs?`, description: 'Semua orang bisa melihat gambar, judul, dan ceritanya. Kamu bisa menyembunyikannya lagi kapan saja.', confirmLabel: 'Tampilkan' }))) return;
    run(() => publishPortfolioAction(item.id, !item.is_published), item.is_published ? 'Disembunyikan. Karya hilang dari situs dalam beberapa menit.' : 'Ditampilkan. Karya muncul di situs paling lama 5 menit lagi.');
  }

  const featured = items.filter((item) => item.is_featured && item.is_published).length;
  function feature(item: PortfolioItem) {
    run(() => featurePortfolioAction(item.id, !item.is_featured), item.is_featured ? `${item.title} tidak lagi diunggulkan.` : `${item.title} diunggulkan. Lima karya pertama tampil di ruangan beranda.`);
  }

  async function remove(item: PortfolioItem) {
    if (!(await ask({ title: 'Hapus karya ini?', description: `${item.title}. Gambar dan ceritanya ikut terhapus. Proyeknya tidak.`, confirmLabel: 'Hapus', variant: 'danger' }))) return;
    run(() => deletePortfolioAction(item.id), 'Karya dihapus.', () => { for (const path of [item.image_path, item.phone_image_path]) if (path) void removePicture(path); });
  }

  async function removeFeedback(item: WorkFeedback) {
    if (!(await ask({ title: 'Hapus masukan ini?', description: 'Masukannya hilang selamanya.', confirmLabel: 'Hapus', variant: 'danger' }))) return;
    run(() => deleteFeedbackAction(item.id), 'Masukan dihapus.');
  }
  const wishes = opinions?.feedback ?? [];
  const wishList = (rows: WorkFeedback[]) => <ul className="divide-y divide-border/70">{rows.map((row) => (
    <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
      <div className="min-w-0 flex-1 basis-64 text-sm">
        <p className="font-medium text-foreground">{items.find((item) => item.id === row.portfolio_item_id)?.title}</p>
        <p className="mt-1 whitespace-pre-wrap break-words text-foreground" translate="no">{row.message}</p>
        <p className="mt-1 text-muted-foreground"><span translate="no">{row.name ? `${row.name}, ` : ''}</span><span>{new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(row.created_at))}</span></p>
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setFeedbackStatusAction(row.id, row.status === 'NEW' ? 'DONE' : 'NEW'), row.status === 'NEW' ? 'Masukan ditandai selesai.' : 'Masukan dibuka lagi.')}>{row.status === 'NEW' ? <><Check aria-hidden="true" />Selesai</> : <><RotateCcw aria-hidden="true" />Buka lagi</>}</Button>
        <Button size="sm" variant="ghost" className="text-danger" disabled={pending} onClick={() => removeFeedback(row)} aria-label="Hapus masukan"><Trash2 aria-hidden="true" /></Button>
      </div>
    </li>))}</ul>;
  const fresh = wishes.filter((row) => row.status === 'NEW');
  const finishedWishes = wishes.filter((row) => row.status === 'DONE');

  const form = (item?: PortfolioItem, project?: Finished | null) => <WorkForm key={item?.id ?? project?.id ?? 'new'} item={item} project={project ?? null} pending={pending} onSave={save} onCancel={() => setEditing(null)} />;

  return (
    <div className="space-y-6">
      {dialog}
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={() => setEditing({ project: null })}><Plus aria-hidden="true" />Tambah karya</Button>
        <Button asChild variant="outline"><a href={`${siteUrl}/portfolio`} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Lihat di situs</a></Button>
      </div>
      <p className="text-sm text-muted-foreground">Beranda memajang lima karya. Yang diunggulkan tampil lebih dulu{featured > 5 ? `, tapi ${featured} terlalu banyak: hanya lima yang muat` : ''}.</p>
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}
      {editing && 'project' in editing && form(undefined, editing.project)}
      {!opinions && <p role="alert" className="rounded-md border border-danger/40 p-3 text-sm text-danger">Nilai dan masukan pengunjung belum bisa dimuat. Muat ulang halaman sebentar lagi.</p>}
      {wishes.length > 0 && !editing && (
        <section id="masukan" className="rounded-lg border border-border bg-surface p-4 sm:p-5">
          <h2 className="font-semibold text-foreground">Masukan pengunjung</h2>
          <p className="mt-1 text-sm text-muted-foreground">Permintaan tambahan atau perbaikan untuk karya gratis. Tidak tampil di situs.</p>
          {fresh.length > 0 ? wishList(fresh) : <p className="mt-3 text-sm text-muted-foreground">Semua masukan sudah selesai.</p>}
          {finishedWishes.length > 0 && <details className="mt-2"><summary className="cursor-pointer text-sm font-medium text-foreground">Yang sudah selesai</summary>{wishList(finishedWishes)}</details>}
        </section>
      )}
      {finished.length > 0 && !editing && (
        <section className="rounded-lg border border-border bg-surface p-4 sm:p-5">
          <h2 className="font-semibold text-foreground">Proyek yang siap dijadikan karya</h2>
          <ul className="mt-2 divide-y divide-border/70">{finished.map((project) => <li key={project.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm text-foreground">{project.name}<Button size="sm" variant="outline" disabled={pending} onClick={() => setEditing({ project })}>Jadikan karya</Button></li>)}</ul>
        </section>
      )}
      {items.length === 0 && !editing && <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Belum ada karya tambahan. Ruang Digital sendiri sudah tampil di situs sebagai karya pertama.</p>}
      <ul className="grid gap-4 md:grid-cols-2">
        {items.map((item) => (
          <li key={item.id} className={`overflow-hidden rounded-lg border border-border bg-surface ${editing && 'item' in editing && editing.item.id === item.id ? 'md:col-span-2' : ''}`}>
            {editing && 'item' in editing && editing.item.id === item.id ? form(item) : (
              <>
                {item.image_url
                  // eslint-disable-next-line @next/next/no-img-element -- already resized before upload
                  ? <img src={item.image_url} alt="" className="aspect-[16/10] w-full border-b border-border object-cover object-top" />
                  : <div className="flex aspect-[16/10] w-full items-center justify-center border-b border-border bg-muted text-muted-foreground"><ImageIcon className="mr-2 size-5" aria-hidden="true" />Belum ada gambar</div>}
                <div className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-3"><h2 className="font-semibold text-foreground">{item.title}</h2><span className={`shrink-0 text-sm font-medium ${item.is_published ? 'text-success' : 'text-muted-foreground'}`}>{item.is_published ? item.is_featured ? 'Tampil, diunggulkan' : 'Tampil di situs' : 'Belum tampil'}</span></div>
                  <p className="text-sm text-muted-foreground">{CATEGORY[item.category]}</p>
                  <p className="text-sm text-foreground">{item.summary}</p>
                  {opinions && item.is_published && <Score score={opinions.scores[item.id]} />}
                  {!item.is_published && (!item.image_path || !item.client_allowed) && <p className="text-sm text-warning">Masih perlu {[!item.image_path && 'gambar', !item.client_allowed && 'izin pemilik'].filter(Boolean).join(' dan ')} sebelum bisa ditampilkan.</p>}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button size="sm" variant={item.is_published ? 'outline' : 'default'} disabled={pending || (!item.is_published && (!item.image_path || !item.client_allowed))} onClick={() => publish(item)}>{item.is_published ? <><EyeOff aria-hidden="true" />Sembunyikan</> : <><Eye aria-hidden="true" />Tampilkan di situs</>}</Button>
                    {item.is_published && <Button size="sm" variant="outline" aria-pressed={item.is_featured} disabled={pending} onClick={() => feature(item)}><Star className={item.is_featured ? 'fill-current' : ''} aria-hidden="true" />{item.is_featured ? 'Batal unggulan' : 'Unggulkan'}</Button>}
                    {item.is_published && <Button asChild size="sm" variant="outline"><a href={`${siteUrl}/portfolio/${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Halamannya</a></Button>}
                    <Button size="sm" variant="outline" disabled={pending} onClick={() => setEditing({ item })}><Pencil aria-hidden="true" />Ubah</Button>
                    <Button size="sm" variant="ghost" className="text-danger" disabled={pending} onClick={() => remove(item)}><Trash2 aria-hidden="true" />Hapus</Button>
                  </div>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Score({ score }: { score: WorkScore | undefined }) {
  if (!score) return <p className="text-sm text-muted-foreground">Belum ada nilai dari pengunjung.</p>;
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-foreground">
      <span className="inline-flex items-center gap-1.5"><Star className="size-4 fill-current text-warning" aria-hidden="true" /><span>{score.rating ? `${score.rating.toLocaleString('id-ID')} dari ${score.count} penilai` : 'Belum ada bintang'}</span></span>
      <span className="inline-flex items-center gap-1.5"><ThumbsUp className="size-4" aria-hidden="true" /><span>{`${score.likes} suka`}</span></span>
      <span className="inline-flex items-center gap-1.5"><ThumbsDown className="size-4" aria-hidden="true" /><span>{`${score.dislikes} tidak suka`}</span></span>
    </p>
  );
}

function WorkForm({ item, project, pending, onSave, onCancel }: { item?: PortfolioItem; project: Finished | null; pending: boolean; onSave: (input: PortfolioInput, picture: File | null, phone: File | null) => void; onCancel: () => void }) {
  const [picture, setPicture] = useState<File | null>(null);
  const [phone, setPhone] = useState<File | null>(null);
  const [preview, setPreview] = useState(item?.image_url ?? null);
  useEffect(() => {
    if (!picture) return;
    const url = URL.createObjectURL(picture);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [picture]);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? '').trim();
    onSave({ projectId: project?.id ?? null, title: text('title'), category: text('category') as PortfolioCategory, summary: text('summary'), liveUrl: text('url') || null, imagePath: item?.image_path ?? null, phoneImagePath: data.get('nophone') === 'on' ? null : item?.phone_image_path ?? null, storyProblem: text('problem') || null, storyBuilt: text('built') || null, storyResult: text('result') || null, clientAllowed: data.get('allowed') === 'on', isFree: data.get('free') === 'on' }, picture, phone);
  }
  return (
    <form onSubmit={submit} className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 sm:p-5">
      <label className="text-sm text-muted-foreground">Judul karya<input autoFocus name="title" required maxLength={100} defaultValue={item?.title ?? project?.name} className={field} /></label>
      <label className="text-sm text-muted-foreground">Jenis<select name="category" defaultValue={item?.category ?? 'website'} className={field}>{Object.entries(CATEGORY).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="text-sm text-muted-foreground sm:col-span-2">Cerita singkat: masalahnya apa, lalu jadi bagaimana<textarea name="summary" required rows={3} maxLength={400} defaultValue={item?.summary} className={field} /></label>
      <label className="text-sm text-muted-foreground sm:col-span-2">Alamat karya (boleh kosong)<input name="url" type="url" pattern="https://.*" title="Diawali https://" maxLength={300} defaultValue={item?.live_url ?? ''} placeholder="https://" className={field} /></label>
      <div className="text-sm text-muted-foreground sm:col-span-2">
        <label>Tangkapan layar<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setPicture(event.target.files?.[0] ?? null)} className={`${field} file:mr-3 file:rounded file:border-0 file:bg-muted file:px-3 file:py-1 file:text-foreground`} /></label>
        <p className="mt-1">Tangkapan layar satu halaman penuh paling bagus, karena di situs gambarnya bergulir sendiri. Tutupi nama, nomor, dan data orang lain.</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
        {preview && <img src={preview} alt="Pratinjau gambar" className="mt-3 aspect-[16/10] w-full max-w-sm rounded-md border border-border object-cover object-top" />}
      </div>
      <div className="text-sm text-muted-foreground sm:col-span-2">
        <label>Tangkapan layar HP (boleh kosong)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setPhone(event.target.files?.[0] ?? null)} className={`${field} file:mr-3 file:rounded file:border-0 file:bg-muted file:px-3 file:py-1 file:text-foreground`} /></label>
        {item?.phone_image_url && !phone && <label className="mt-2 flex items-center gap-2 text-foreground"><input name="nophone" type="checkbox" className="size-4 accent-primary" />Hapus gambar HP yang sekarang</label>}
      </div>
      <fieldset className="grid gap-4 sm:col-span-2"><legend className="text-sm font-medium text-foreground">Cerita di halaman karya (boleh kosong)</legend>
        <label className="text-sm text-muted-foreground">Masalahnya<textarea name="problem" rows={2} maxLength={800} defaultValue={item?.story_problem ?? ''} className={field} /></label>
        <label className="text-sm text-muted-foreground">Yang dibuat<textarea name="built" rows={2} maxLength={800} defaultValue={item?.story_built ?? ''} className={field} /></label>
        <label className="text-sm text-muted-foreground">Yang bisa dilakukan sekarang<textarea name="result" rows={2} maxLength={800} defaultValue={item?.story_result ?? ''} className={field} /></label>
      </fieldset>
      <label className="flex items-start gap-3 text-sm text-foreground sm:col-span-2"><input name="allowed" type="checkbox" defaultChecked={item?.client_allowed} className="mt-0.5 size-5 shrink-0 accent-primary" />Pemilik karya ini sudah mengizinkan namanya dan gambarnya ditampilkan untuk umum.</label>
      <label className="flex items-start gap-3 text-sm text-foreground sm:col-span-2"><input name="free" type="checkbox" defaultChecked={item?.is_free} className="mt-0.5 size-5 shrink-0 accent-primary" />Gratis dipakai siapa saja. Karyanya ikut tampil di rak gratis etalase, asal alamatnya terisi.</label>
      <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan'}</Button><Button type="button" variant="outline" disabled={pending} onClick={onCancel}>Batal</Button></div>
    </form>
  );
}
