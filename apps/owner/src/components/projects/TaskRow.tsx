'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import type { MilestoneRead, TaskPriority, TaskRead, TaskStatus } from '@ruang-digital/types';
import type { TaskChange } from '@/lib/projects/service';
import { TASK_PRIORITY, TASK_STATUS } from '@/lib/projects/labels';
import { shortDate } from '@/lib/finance/format';
import { useConfirm } from '@/components/crm/useConfirm';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
interface Props { task: TaskRead; today: string; locked?: boolean; pending: boolean; context?: ReactNode; stages?: MilestoneRead[]; onChange: (change: TaskChange) => void; onDelete?: () => void }

export function TaskRow({ task, today, locked, pending, context, stages, onChange, onDelete }: Props) {
  const { ask, dialog } = useConfirm();
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const closed = task.status === 'DONE' || task.status === 'CANCELLED';
  const late = !closed && !!task.due_date && task.due_date < today;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onChange({ title: String(data.get('title')), status, priority: data.get('priority') as TaskPriority, due_date: String(data.get('due')) || null, blocker_reason: status === 'BLOCKED' ? String(data.get('reason')) : null, ...(stages ? { milestone_id: String(data.get('stage')) } : {}) });
    setEditing(false);
  }

  if (editing) return (
    <form onSubmit={submit} className="grid gap-3 rounded-md bg-muted/50 p-3 sm:grid-cols-3">
      <label className="text-sm text-muted-foreground sm:col-span-3">Tugas<input autoFocus name="title" required maxLength={300} defaultValue={task.title} className={field} /></label>
      <label className="text-sm text-muted-foreground">Status<select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} className={field}>{Object.entries(TASK_STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="text-sm text-muted-foreground">Prioritas<select name="priority" defaultValue={task.priority} className={field}>{Object.entries(TASK_PRIORITY).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="text-sm text-muted-foreground">Tenggat<input name="due" type="date" defaultValue={task.due_date ?? ''} className={field} /></label>
      {status === 'BLOCKED' && <label className="text-sm text-muted-foreground sm:col-span-3">Kenapa macet?<input name="reason" required minLength={3} maxLength={500} defaultValue={task.blocker_reason ?? ''} className={field} /></label>}
      {stages && <label className="text-sm text-muted-foreground sm:col-span-3">Tahap<select name="stage" defaultValue={task.milestone_id} className={field}>{stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}</select></label>}
      <div className="flex flex-wrap gap-2 sm:col-span-3"><Button type="submit" size="sm" disabled={pending}>Simpan</Button><Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}>Batal</Button>
        {onDelete && <Button type="button" size="sm" variant="ghost" className="ml-auto text-danger" disabled={pending} onClick={async () => { if (await ask({ title: 'Hapus tugas ini?', description: `${task.title}. Tugas yang dihapus tidak bisa dikembalikan.`, confirmLabel: 'Hapus', variant: 'danger' })) onDelete(); }}><Trash2 aria-hidden="true" />Hapus</Button>}</div>
      {dialog}
    </form>
  );

  return (
    <div className="flex items-start gap-3 py-2.5">
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-primary" checked={task.status === 'DONE'} disabled={locked || pending || task.status === 'CANCELLED'} aria-label={`Selesai: ${task.title}`} onChange={(e) => onChange({ status: e.target.checked ? 'DONE' : 'TODO' })} />
      <div className="min-w-0 flex-1 text-sm">
        <p className={closed ? 'text-muted-foreground line-through' : 'text-foreground'}>{task.title}</p>
        <p className="flex flex-wrap gap-x-3 text-muted-foreground">
          {context}
          {task.due_date && <span className={late ? 'font-medium text-danger' : ''}>{late ? 'Lewat tenggat ' : 'Tenggat '}{shortDate(task.due_date)}</span>}
          {(task.status === 'IN_PROGRESS' || task.status === 'CANCELLED') && <span>{TASK_STATUS[task.status]}</span>}
          {task.status === 'BLOCKED' && <span className="font-medium text-danger">Macet: {task.blocker_reason}</span>}
          {!closed && (task.priority === 'HIGH' || task.priority === 'URGENT') && <span className="font-medium text-warning">{TASK_PRIORITY[task.priority]}</span>}
        </p>
      </div>
      {!locked && <Button variant="ghost" size="icon" disabled={pending} aria-label={`Ubah: ${task.title}`} onClick={() => { setStatus(task.status); setEditing(true); }}><Pencil aria-hidden="true" /></Button>}
    </div>
  );
}
