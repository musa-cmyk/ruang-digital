'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { OpenTask, TaskChange } from '@/lib/projects/service';
import { updateTaskAction } from '@/lib/projects/actions';
import { TaskRow } from './TaskRow';

export function TaskListClient({ tasks, today, weekEnd }: { tasks: OpenTask[]; today: string; weekEnd: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const groups: Array<[string, OpenTask[]]> = [
    ['Lewat tenggat', tasks.filter((task) => task.due_date && task.due_date < today)],
    ['Hari ini', tasks.filter((task) => task.due_date === today)],
    ['7 hari ke depan', tasks.filter((task) => task.due_date && task.due_date > today && task.due_date <= weekEnd)],
    ['Nanti', tasks.filter((task) => task.due_date && task.due_date > weekEnd)],
    ['Tanpa tenggat', tasks.filter((task) => !task.due_date)],
  ];
  const change = (id: string, value: TaskChange) => {
    setError('');
    start(async () => {
      try { const result = await updateTaskAction(id, value); if (result.success) router.refresh(); else setError(result.error.message); }
      catch { setError('Koneksi terputus. Muat ulang halaman, lalu periksa hasilnya.'); }
    });
  };
  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-md border border-danger/40 p-3 text-sm text-danger">{error}</p>}
      {groups.filter(([, rows]) => rows.length).map(([title, rows]) => (
        <section key={title}>
          <h2 className={`mb-2 font-semibold ${title === 'Lewat tenggat' ? 'text-danger' : 'text-foreground'}`}>{title} ({rows.length})</h2>
          <ul className="divide-y divide-border/70 rounded-lg border border-border bg-surface px-4 py-1 sm:px-5">
            {rows.map((task) => <li key={task.id}><TaskRow task={task} today={today} pending={pending} onChange={(value) => change(task.id, value)} context={<Link href={`/projects/${task.project_id}`} className="font-medium hover:underline">{task.project_name}</Link>} /></li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
