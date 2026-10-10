/**
 * @file apps/owner/src/components/crm/StatusBadge.tsx
 * @description Accessible, dark-first status badges for CRM entities
 */

import * as React from 'react';
import { Badge } from '@ruang-digital/ui/components/badge';
import type { LeadStatus, ClientStatus, InboundRequestStatus } from '@ruang-digital/types';

export function ClientStatusBadge({ status }: { status: ClientStatus }) {
  if (status === 'ACTIVE') {
    return (
      <Badge
        variant="outline"
        className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400 font-mono text-[11px] tracking-wider"
      >
        <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
        ACTIVE
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="border-slate-700 bg-slate-800/40 text-slate-400 font-mono text-[11px] tracking-wider"
    >
      <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-slate-500" />
      ARCHIVED
    </Badge>
  );
}

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  switch (status) {
    case 'NEW':
      return (
        <Badge
          variant="outline"
          className="border-[#B7F34A]/40 bg-[#B7F34A]/10 text-[#B7F34A] font-mono text-[11px] tracking-wider"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#B7F34A]" />
          NEW
        </Badge>
      );
    case 'CONTACTED':
      return (
        <Badge
          variant="outline"
          className="border-sky-500/40 bg-sky-500/10 text-sky-400 font-mono text-[11px] tracking-wider"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-sky-400" />
          CONTACTED
        </Badge>
      );
    case 'DISCUSSION':
      return (
        <Badge
          variant="outline"
          className="border-indigo-500/40 bg-indigo-500/10 text-indigo-400 font-mono text-[11px] tracking-wider"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-indigo-400" />
          DISCUSSION
        </Badge>
      );
    case 'QUALIFIED':
      return (
        <Badge
          variant="outline"
          className="border-amber-500/40 bg-amber-500/10 text-amber-400 font-mono text-[11px] tracking-wider"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-400" />
          QUALIFIED
        </Badge>
      );
    case 'QUOTATION':
      return (
        <Badge
          variant="outline"
          className="border-purple-500/40 bg-purple-500/10 text-purple-400 font-mono text-[11px] tracking-wider"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-purple-400" />
          QUOTATION
        </Badge>
      );
    case 'CONVERTED':
      return (
        <Badge
          variant="outline"
          className="border-emerald-500/40 bg-emerald-500/10 text-emerald-400 font-mono text-[11px] tracking-wider"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
          CONVERTED
        </Badge>
      );
    case 'NOT_QUALIFIED':
      return (
        <Badge
          variant="outline"
          className="border-zinc-600 bg-zinc-800/60 text-zinc-400 font-mono text-[11px] tracking-wider"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-zinc-500" />
          NOT QUALIFIED
        </Badge>
      );
    case 'LOST':
      return (
        <Badge
          variant="outline"
          className="border-rose-500/40 bg-rose-500/10 text-rose-400 font-mono text-[11px] tracking-wider"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-rose-400" />
          LOST
        </Badge>
      );
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export function InboundStatusBadge({ status }: { status: InboundRequestStatus }) {
  switch (status) {
    case 'NEW':
      return (
        <Badge
          variant="outline"
          className="border-[#B7F34A]/50 bg-[#B7F34A]/15 text-[#B7F34A] font-mono text-[11px] tracking-wider animate-pulse"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#B7F34A]" />
          NEW
        </Badge>
      );
    case 'REVIEWED':
      return (
        <Badge
          variant="outline"
          className="border-sky-500/40 bg-sky-500/10 text-sky-400 font-mono text-[11px] tracking-wider"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-sky-400" />
          REVIEWED
        </Badge>
      );
    case 'CONVERTED':
      return (
        <Badge
          variant="outline"
          className="border-emerald-500/40 bg-emerald-500/10 text-emerald-400 font-mono text-[11px] tracking-wider"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
          CONVERTED
        </Badge>
      );
    case 'REJECTED':
      return (
        <Badge
          variant="outline"
          className="border-rose-500/40 bg-rose-500/10 text-rose-400 font-mono text-[11px] tracking-wider"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-rose-400" />
          REJECTED
        </Badge>
      );
    case 'ARCHIVED':
      return (
        <Badge
          variant="outline"
          className="border-slate-700 bg-slate-800/40 text-slate-400 font-mono text-[11px] tracking-wider"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-slate-500" />
          ARCHIVED
        </Badge>
      );
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}
