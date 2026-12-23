import type { ProjectStatus, TaskPriority, TaskStatus } from '@ruang-digital/types';

const calm = 'border-border bg-muted text-muted-foreground';
const busy = 'border-info/40 bg-info/10 text-info';
const wait = 'border-warning/40 bg-warning/10 text-warning';
const good = 'border-success/40 bg-success/10 text-success';
export const PROJECT_STATUS: Record<ProjectStatus, { label: string; tone: string }> = {
  PLANNED: { label: 'Direncanakan', tone: calm },
  IN_PROGRESS: { label: 'Dikerjakan', tone: busy },
  WAITING_CLIENT: { label: 'Menunggu klien', tone: wait },
  BLOCKED: { label: 'Macet', tone: 'border-danger/40 bg-danger/10 text-danger' },
  REVIEW: { label: 'Dicek klien', tone: busy },
  REVISION: { label: 'Revisi', tone: busy },
  READY_TO_DEPLOY: { label: 'Siap tayang', tone: busy },
  DEPLOYED: { label: 'Sudah tayang', tone: good },
  HANDOVER: { label: 'Serah terima', tone: good },
  COMPLETED: { label: 'Selesai', tone: good },
  ON_HOLD: { label: 'Ditunda', tone: wait },
  CANCELLED: { label: 'Dibatalkan', tone: calm },
};
export const TASK_STATUS: Record<TaskStatus, string> = { TODO: 'Belum mulai', IN_PROGRESS: 'Dikerjakan', BLOCKED: 'Macet', DONE: 'Selesai', CANCELLED: 'Tidak jadi' };
export const TASK_PRIORITY: Record<TaskPriority, string> = { LOW: 'Rendah', NORMAL: 'Biasa', HIGH: 'Tinggi', URGENT: 'Mendesak' };
export const isClosed = (status: ProjectStatus) => status === 'COMPLETED' || status === 'CANCELLED';
export const needsReason = (from: ProjectStatus, to: ProjectStatus) => isClosed(from) || ['WAITING_CLIENT', 'BLOCKED', 'ON_HOLD', 'CANCELLED'].includes(to);
export const DEFAULT_STAGES = ['Persiapan bahan', 'Pengerjaan', 'Revisi', 'Tayang dan serah terima'];
