import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import type { ProjectOverview } from '@ruang-digital/types';
import { PageHeader, PageLayout } from '@/components/page';
import { ProgressBar, ProjectStatusBadge } from '@/components/projects/ProjectParts';
import { shortDate } from '@/lib/finance/format';
import { isClosed } from '@/lib/projects/labels';
import { listProjects } from '@/lib/projects/service';

export default async function ProjectsPage() {
  const result = await listProjects();
  const active = result.success ? result.data.filter((project) => !isClosed(project.status)) : [];
  const closed = result.success ? result.data.filter((project) => isClosed(project.status)) : [];
  return (
    <PageLayout>
      <PageHeader title="Projects" description="Pekerjaan untuk klien, tahapnya, dan tenggatnya." actions={<Button asChild><Link href="/projects/new"><Plus aria-hidden="true" />Buat proyek</Link></Button>} />
      {!result.success ? <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Proyek gagal dimuat: {result.error.message}</p>
        : active.length === 0 ? <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Tidak ada proyek berjalan. Buat dari penawaran yang sudah terbit, atau tekan Buat proyek.</p>
        : <ProjectList projects={active} />}
      {closed.length > 0 && <details className="space-y-3"><summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">Selesai dan dibatalkan ({closed.length})</summary><div className="pt-3"><ProjectList projects={closed} /></div></details>}
    </PageLayout>
  );
}

function ProjectList({ projects }: { projects: ProjectOverview[] }) {
  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
      {projects.map((project) => (
        <li key={project.id}><Link href={`/projects/${project.id}`} className="grid gap-3 px-4 py-4 hover:bg-surface-elevated sm:grid-cols-[minmax(0,1fr)_auto_13rem] sm:items-center sm:gap-5 sm:px-5">
          <span className="min-w-0"><span className="block font-semibold text-foreground">{project.name}</span>
            <span className="block text-sm text-muted-foreground">{project.client_name}{project.deadline && <>, <span className={project.is_overdue ? 'font-medium text-danger' : ''}>{project.is_overdue ? 'lewat tenggat' : 'tenggat'} {shortDate(project.deadline)}</span></>}</span></span>
          <span className="justify-self-start"><ProjectStatusBadge status={project.status} /></span>
          <ProgressBar value={project.progress} label={`Kemajuan ${project.name}`} />
        </Link></li>
      ))}
    </ul>
  );
}
