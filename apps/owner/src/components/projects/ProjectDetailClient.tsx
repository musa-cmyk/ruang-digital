'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Download, Images, Pencil, Printer, Quote, Plus, Trash2 } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import type { CrmResult, MilestoneRead, ProjectStatus, TaskPriority } from '@ruang-digital/types';
import type { ProjectDetail } from '@/lib/projects/service';
import { addStageAction, addTaskAction, deleteStageAction, deleteTaskAction, setProjectStatusAction, updateProjectAction, updateStageAction, updateTaskAction } from '@/lib/projects/actions';
import { PROJECT_STATUS, TASK_PRIORITY, isClosed, needsReason } from '@/lib/projects/labels';
import { longDate } from '@/lib/finance/format';
import { ProjectTrackingPanel } from '@/components/tracking/ProjectTrackingPanel';
import type { ProjectTracking } from '@/lib/tracking/service';
import { ProgressBar, ProjectStatusBadge } from './ProjectParts';
import { TaskRow } from './TaskRow';
import { MailNote } from '@/components/mails/MailNote';
import { PracticeBadge } from '@/components/finance/PracticeMark';
import type { MailState } from '@/lib/mails/service';
import { useConfirm } from '@/components/crm/useConfirm';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';

export function ProjectDetailClient({ project, stages, tasks, today, quotation, tracking, receipt, siteUrl }: ProjectDetail & { receipt: { id: string; number: string; issuedAt: string; practice: boolean; mail: MailState | null } | null; tracking: ProjectTracking | null; siteUrl: string; today: string; quotation: { id: string; number: string } | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<ProjectStatus>(project.status);
  /** Stage whose settings are open, or the stage receiving a new task, or 'new' for a new stage. */
  const [openStage, setOpenStage] = useState<{ id: string; mode: 'edit' | 'task' } | 'new' | null>(null);
  const locked = isClosed(project.status);
  const totalWeight = stages.reduce((sum, stage) => sum + stage.weight, 0) || 1;
  const changingStatus = status !== project.status;

  function run<T>(work: () => Promise<CrmResult<T>>, success = '', after?: () => void) {
    setMessage(null);
    start(async () => {
      try {
        const result = await work();
        if (!result.success) { setMessage({ error: true, text: result.error.message }); return; }
        if (success) setMessage({ error: false, text: success });
        after?.();
        router.refresh();
      } catch { setMessage({ error: true, text: 'Koneksi terputus. Muat ulang halaman, lalu periksa hasilnya.' }); }
    });
  }
  const values = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    return (name: string) => String(data.get(name) ?? '').trim();
  };

  return (
    <div className="space-y-6">
      <Link href="/projects" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden="true" />Kembali ke proyek</Link>
      <section className="rounded-lg border border-border bg-surface p-5 sm:p-6">
        {editing ? (
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(event) => {
            const get = values(event);
            run(() => updateProjectAction(project.id, { name: get('name'), description: get('description') || null, start_date: get('start') || null, deadline: get('deadline') || null }), 'Proyek tersimpan.', () => setEditing(false));
          }}>
            <label className="text-sm text-muted-foreground sm:col-span-2">Nama proyek<input autoFocus name="name" required maxLength={150} defaultValue={project.name} className={field} /></label>
            <label className="text-sm text-muted-foreground">Mulai<input name="start" type="date" defaultValue={project.start_date ?? ''} className={field} /></label>
            <label className="text-sm text-muted-foreground">Tenggat<input name="deadline" type="date" defaultValue={project.deadline ?? ''} className={field} /></label>
            <label className="text-sm text-muted-foreground sm:col-span-2">Catatan<textarea name="description" rows={3} maxLength={4000} defaultValue={project.description ?? ''} className={field} /></label>
            <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={pending}>Simpan</Button><Button type="button" variant="outline" onClick={() => setEditing(false)}>Batal</Button></div>
          </form>
        ) : (
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold text-foreground">{project.name}</h1><ProjectStatusBadge status={project.status} /></div>
              {project.status_note && <p className="text-sm text-foreground">{project.status_note}</p>}
              <p className="text-sm text-muted-foreground"><span>{project.project_number}</span>, <Link href={`/crm/clients/${project.client_id}`} className="font-medium text-foreground hover:underline">{project.client_name}</Link>
                {quotation && <>, dari penawaran <Link href={`/sales/quotations/${quotation.id}`} className="font-medium text-foreground hover:underline">{quotation.number}</Link></>}</p>
              <p className={`text-sm ${project.is_overdue ? 'font-medium text-danger' : 'text-muted-foreground'}`}>{project.deadline ? `${project.is_overdue ? 'Lewat tenggat' : 'Tenggat'} ${longDate(project.deadline)}` : 'Belum ada tenggat'}</p>
              {project.description && <p className="max-w-prose whitespace-pre-wrap pt-2 text-sm text-muted-foreground">{project.description}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {['DEPLOYED', 'HANDOVER', 'COMPLETED'].includes(project.status) && <Button asChild variant="outline"><Link href={`/projects/portfolio?proyek=${project.id}`}><Images aria-hidden="true" />Jadikan karya</Link></Button>}
              {['HANDOVER', 'COMPLETED'].includes(project.status) && <Button asChild variant="outline"><Link href={`/projects/testimonials?proyek=${project.id}`}><Quote aria-hidden="true" />Minta testimoni</Link></Button>}
              {!locked && <Button variant="outline" disabled={pending} onClick={() => setEditing(true)}><Pencil aria-hidden="true" />Ubah</Button>}
            </div>
          </div>
        )}
        <div className="mt-5 max-w-xl"><ProgressBar value={project.progress} label="Kemajuan proyek" /></div>
        <form className="mt-5 flex flex-wrap items-end gap-3 border-t border-border pt-4" onSubmit={(event) => { const get = values(event); run(() => setProjectStatusAction(project.id, status, get('note') || null), 'Status diperbarui.'); }}>
          <label className="text-sm text-muted-foreground">Status proyek<select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)} className={`${field} sm:w-52`}>{Object.entries(PROJECT_STATUS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}</select></label>
          {changingStatus && <>
            <label className="min-w-56 flex-1 text-sm text-muted-foreground">{needsReason(project.status, status) ? 'Alasan' : 'Catatan (boleh kosong)'}<input name="note" required={needsReason(project.status, status)} minLength={3} maxLength={500} className={field} /></label>
            <Button type="submit" disabled={pending}>Simpan status</Button><Button type="button" variant="outline" onClick={() => setStatus(project.status)}>Batal</Button>
          </>}
        </form>
      </section>
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}
      {locked && <p className="text-sm text-muted-foreground">Proyek ini sudah ditutup, jadi tugasnya tidak bisa diubah. Untuk melanjutkan, ganti statusnya di atas.</p>}

      {quotation && (
        <section className="space-y-3 rounded-lg border border-border bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3"><h2 className="font-semibold text-foreground">Tanda terima</h2>{receipt && <span className="text-sm text-muted-foreground">{`${receipt.number}, ${longDate(receipt.issuedAt)}`}</span>}{receipt?.practice && <PracticeBadge />}</div>
            {receipt && <div className="flex flex-wrap gap-2"><Button asChild size="sm" variant="outline"><a href={`/api/tanda-terima/${project.id}`} target="_blank" rel="noopener"><Printer aria-hidden="true" />Lihat dan cetak</a></Button><Button asChild size="sm" variant="outline"><a href={`/api/tanda-terima/${project.id}?unduh`} download><Download aria-hidden="true" />Unduh PDF</a></Button></div>}
          </div>
          {receipt ? <MailNote kind="RECEIPT" refId={receipt.id} mail={receipt.mail} email={project.client_email} clientId={project.client_id} /> : <p className="text-sm text-muted-foreground">Jadi dan terkirim sendiri setelah pembayaran uang mukanya kamu catat di invoice.</p>}
        </section>
      )}

      {tracking ? <ProjectTrackingPanel project={project} tracking={tracking} siteUrl={siteUrl} /> : <p role="alert" className="rounded-md border border-danger/40 p-3 text-sm text-danger">Tautan pantau belum bisa dimuat. Coba lagi sebentar.</p>}

      <ol className="space-y-4">
        {stages.map((stage) => {
          const own = tasks.filter((task) => task.milestone_id === stage.id);
          const active = own.filter((task) => task.status !== 'CANCELLED');
          const mode = openStage !== null && openStage !== 'new' && openStage.id === stage.id ? openStage.mode : null;
          return (
            <li key={stage.id} className="rounded-lg border border-border bg-surface p-4 sm:p-5">
              {mode === 'edit' ? <StageForm stage={stage} pending={pending} onCancel={() => setOpenStage(null)} onSave={(name, weight) => run(() => updateStageAction(stage.id, { name, weight }), '', () => setOpenStage(null))}
                onDelete={own.length === 0 && stages.length > 1 ? () => run(() => deleteStageAction(stage.id), 'Tahap dihapus.') : undefined} /> : (
                <div className="flex items-center justify-between gap-3">
                  <div><h2 className="font-semibold text-foreground">{stage.name}</h2>
                    <p className="text-sm text-muted-foreground">{active.length ? `${active.filter((task) => task.status === 'DONE').length} dari ${active.length} tugas selesai` : stage.is_done ? 'Selesai' : 'Belum ada tugas'}, {Math.round((100 * stage.weight) / totalWeight)}% dari proyek</p></div>
                  {!locked && <Button variant="ghost" size="icon" disabled={pending} aria-label={`Ubah tahap ${stage.name}`} onClick={() => setOpenStage({ id: stage.id, mode: 'edit' })}><Pencil aria-hidden="true" /></Button>}
                </div>
              )}
              {own.length > 0 && <ul className="mt-2 divide-y divide-border/70 border-t border-border">{own.map((task) => <li key={task.id}><TaskRow task={task} today={today} stages={stages} locked={locked} pending={pending} onChange={(change) => run(() => updateTaskAction(task.id, change))} onDelete={() => run(() => deleteTaskAction(task.id), 'Tugas dihapus.')} /></li>)}</ul>}
              {!locked && (mode === 'task' ? (
                <form className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-[minmax(0,1fr)_9rem_10rem_auto_auto] sm:items-end" onSubmit={(event) => {
                  const get = values(event); const form = event.currentTarget;
                  run(() => addTaskAction({ project_id: project.id, milestone_id: stage.id, title: get('title'), priority: get('priority') as TaskPriority, due_date: get('due') || null }), '', () => { form.reset(); form.querySelector('input')?.focus(); });
                }}>
                  <label className="text-sm text-muted-foreground">Tugas baru<input autoFocus name="title" required maxLength={300} className={field} /></label>
                  <label className="text-sm text-muted-foreground">Prioritas<select name="priority" defaultValue="NORMAL" className={field}>{Object.entries(TASK_PRIORITY).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                  <label className="text-sm text-muted-foreground">Tenggat<input name="due" type="date" className={field} /></label>
                  <Button type="submit" disabled={pending}>Tambah</Button><Button type="button" variant="outline" onClick={() => setOpenStage(null)}>Tutup</Button>
                </form>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button variant="ghost" size="sm" disabled={pending} onClick={() => setOpenStage({ id: stage.id, mode: 'task' })}><Plus aria-hidden="true" />Tambah tugas</Button>
                  {active.length === 0 && <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => updateStageAction(stage.id, { is_done: !stage.is_done }))}>{stage.is_done ? 'Batalkan selesai' : 'Tandai tahap selesai'}</Button>}
                </div>
              ))}
            </li>
          );
        })}
      </ol>
      {!locked && (openStage === 'new'
        ? <div className="rounded-lg border border-border bg-surface p-4 sm:p-5"><StageForm pending={pending} onCancel={() => setOpenStage(null)} onSave={(name, weight) => run(() => addStageAction(project.id, name, weight, Math.max(0, ...stages.map((stage) => stage.sort_order)) + 1), '', () => setOpenStage(null))} /></div>
        : <Button variant="outline" disabled={pending} onClick={() => setOpenStage('new')}><Plus aria-hidden="true" />Tambah tahap</Button>)}
    </div>
  );
}

function StageForm({ stage, pending, onSave, onCancel, onDelete }: { stage?: MilestoneRead; pending: boolean; onSave: (name: string, weight: number) => void; onCancel: () => void; onDelete?: () => void }) {
  const { ask, dialog } = useConfirm();
  return (
    <form className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); onSave(String(data.get('name')).trim(), Number(data.get('weight'))); }}>
      <label className="text-sm text-muted-foreground">Nama tahap<input autoFocus name="name" required maxLength={100} defaultValue={stage?.name} className={field} /></label>
      <label className="text-sm text-muted-foreground">Besar pekerjaan<input name="weight" type="number" required min="1" max="100" step="1" defaultValue={stage?.weight ?? 1} className={field} /></label>
      <p className="text-sm text-muted-foreground sm:col-span-2">Angka 2 berarti dua kali lebih besar dari tahap yang angkanya 1. Persentasenya dihitung otomatis.</p>
      <div className="flex flex-wrap gap-2 sm:col-span-2"><Button type="submit" size="sm" disabled={pending}>Simpan tahap</Button><Button type="button" size="sm" variant="outline" onClick={onCancel}>Batal</Button>
        {onDelete && <Button type="button" size="sm" variant="ghost" className="ml-auto text-danger" disabled={pending} onClick={async () => { if (await ask({ title: 'Hapus tahap ini?', description: stage?.name ?? '', confirmLabel: 'Hapus', variant: 'danger' })) onDelete(); }}><Trash2 aria-hidden="true" />Hapus tahap</Button>}</div>
      {dialog}
    </form>
  );
}
