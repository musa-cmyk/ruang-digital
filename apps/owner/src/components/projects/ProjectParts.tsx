import { Badge } from '@ruang-digital/ui/components/badge';
import type { ProjectStatus } from '@ruang-digital/types';
import { PROJECT_STATUS } from '@/lib/projects/labels';

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return <Badge variant="outline" className={`whitespace-nowrap ${PROJECT_STATUS[status].tone}`}>{PROJECT_STATUS[status].label}</Badge>;
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="h-2 min-w-16 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${value}%` }} /></div>
      <span className="w-10 text-right text-sm font-semibold tabular-nums text-foreground">{value}%</span>
    </div>
  );
}
