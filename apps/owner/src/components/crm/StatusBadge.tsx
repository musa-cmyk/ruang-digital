/**
 * @file apps/owner/src/components/crm/StatusBadge.tsx
 * @description Accessible status badges for CRM entities, readable in both themes
 */

import * as React from 'react';
import { Badge } from '@ruang-digital/ui/components/badge';
import type { LeadStatus, ClientStatus, InboundRequestStatus } from '@ruang-digital/types';

const TONES = {
  accent: 'border-accent-text/40 bg-accent/15 text-accent-text',
  info: 'border-info/40 bg-info/10 text-info',
  indigo: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  warning: 'border-warning/40 bg-warning/10 text-warning',
  purple: 'border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-300',
  success: 'border-success/40 bg-success/10 text-success',
  danger: 'border-danger/40 bg-danger/10 text-danger',
  neutral: 'border-border bg-muted text-muted-foreground',
} as const;

const STATUS_TONES: Record<string, keyof typeof TONES> = {
  NEW: 'accent', CONTACTED: 'info', REVIEWED: 'info', DISCUSSION: 'indigo', QUALIFIED: 'warning', QUOTATION: 'purple',
  ACTIVE: 'success', CONVERTED: 'success', LOST: 'danger', REJECTED: 'danger', NOT_QUALIFIED: 'neutral', ARCHIVED: 'neutral',
};

export const CRM_STATUS: Record<string, string> = {
  NEW: 'Baru', CONTACTED: 'Sudah dihubungi', REVIEWED: 'Sudah dibaca', DISCUSSION: 'Diskusi', QUALIFIED: 'Cocok', QUOTATION: 'Penawaran',
  ACTIVE: 'Aktif', CONVERTED: 'Jadi klien', LOST: 'Tidak jadi', REJECTED: 'Ditolak', NOT_QUALIFIED: 'Tidak cocok', ARCHIVED: 'Diarsipkan',
};

function StatusBadge({ status, label = CRM_STATUS[status] }: { status: string; label?: string }) {
  return (
    <Badge variant="outline" className={TONES[STATUS_TONES[status] ?? 'neutral']}>
      <span className="mr-1.5 inline-block size-1.5 rounded-full bg-current" aria-hidden="true" />
      {label ?? status}
    </Badge>
  );
}

export function ClientStatusBadge({ status }: { status: ClientStatus }) {
  return <StatusBadge status={status} />;
}

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  return <StatusBadge status={status} />;
}

export function InboundStatusBadge({ status }: { status: InboundRequestStatus }) {
  return <StatusBadge status={status} label={status === 'CONVERTED' ? 'Jadi lead' : undefined} />;
}
