/**
 * @file apps/owner/src/components/crm/LeadsPipelineClient.tsx
 * @description Kanban pipeline and table/cards list view for Leads with safe status transitions & mobile support
 */

'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@ruang-digital/ui/components/button';
import { Input } from '@ruang-digital/ui/components/input';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@ruang-digital/ui/components/table';
import type { LeadRead, LeadStatus, ClientRead } from '@ruang-digital/types';
import { LeadStatusBadge } from './StatusBadge';
import { EmptyState } from './EmptyState';
import { ConflictAlert } from './ConflictAlert';
import { CreateLeadDialog } from './CreateLeadDialog';

export interface LeadsPipelineClientProps {
  initialLeads: LeadRead[];
  clients: ClientRead[];
}

const PIPELINE_COLUMNS: { status: LeadStatus; label: string; accentColor: string }[] = [
  { status: 'NEW', label: 'Baru', accentColor: 'border-accent-text/40 bg-accent/5 text-accent-text' },
  { status: 'CONTACTED', label: 'Sudah dihubungi', accentColor: 'border-info/40 bg-info/5 text-info' },
  { status: 'DISCUSSION', label: 'Diskusi', accentColor: 'border-indigo-500/40 bg-indigo-500/5 text-indigo-700 dark:text-indigo-300' },
  { status: 'QUALIFIED', label: 'Cocok', accentColor: 'border-warning/40 bg-warning/5 text-warning' },
  { status: 'QUOTATION', label: 'Penawaran', accentColor: 'border-purple-500/40 bg-purple-500/5 text-purple-700 dark:text-purple-300' },
  { status: 'CONVERTED', label: 'Jadi klien', accentColor: 'border-success/40 bg-success/5 text-success' },
];

function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function LeadsPipelineClient({
  initialLeads,
  clients,
}: LeadsPipelineClientProps) {
  const router = useRouter();
  const [viewMode, setViewMode] = React.useState<'kanban' | 'list'>('kanban');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState<string>('ALL');

  // Conflict / error tracking
  const [conflictError, setConflictError] = React.useState<string | null>(null);
  const [generalError, setGeneralError] = React.useState<string | null>(null);

  // Format IDR currency
  const formatIDR = (val?: number | null) => {
    if (val === null || val === undefined) return '-';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Overdue check helper using local browser calendar date
  const localToday = getLocalDateString();
  const isLeadOverdue = (lead: LeadRead) =>
    Boolean(lead.follow_up_date) &&
    lead.follow_up_date! < localToday &&
    !['CONVERTED', 'LOST', 'NOT_QUALIFIED'].includes(lead.status);

  // Filter leads
  const filteredLeads = React.useMemo(() => {
    return initialLeads.filter((lead) => {
      if (statusFilter !== 'ALL' && lead.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchTitle = lead.title.toLowerCase().includes(query);
        const matchName = lead.contact_name.toLowerCase().includes(query);
        const matchCompany = lead.company_name ? lead.company_name.toLowerCase().includes(query) : false;
        if (!matchTitle && !matchName && !matchCompany) return false;
      }
      return true;
    });
  }, [initialLeads, statusFilter, searchQuery]);

  // Compute metrics
  const totalLeads = initialLeads.length;
  const activeLeads = initialLeads.filter((l) => !['CONVERTED', 'LOST', 'NOT_QUALIFIED'].includes(l.status)).length;
  const convertedLeads = initialLeads.filter((l) => l.status === 'CONVERTED').length;
  const totalPipelineValue = initialLeads
    .filter((l) => !['CONVERTED', 'LOST', 'NOT_QUALIFIED'].includes(l.status))
    .reduce((sum, l) => sum + (l.estimated_value ? Number(l.estimated_value) : 0), 0);

  // Terminal leads (filtered)
  const notQualifiedLeads = filteredLeads.filter((l) => l.status === 'NOT_QUALIFIED');
  const lostLeads = filteredLeads.filter((l) => l.status === 'LOST');

  return (
    <div className="space-y-6">
      {/* Top Banner Conflicts */}
      {conflictError && (
        <ConflictAlert message={conflictError} onReload={() => router.refresh()} />
      )}
      {generalError && (
        <div className="rounded-md border border-danger/30 bg-danger/10 p-3 text-xs text-danger flex items-center justify-between">
          <span>{generalError}</span>
          <button type="button" onClick={() => setGeneralError(null)} className="text-xs opacity-75 hover:opacity-100">✕</button>
        </div>
      )}

      {/* METRICS & TOP BAR */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-surface px-4 py-2.5">
            <span className="text-xs uppercase text-muted-foreground">Total calon klien</span>
            <p className="text-xl font-bold text-foreground">{totalLeads}</p>
          </div>
          <div className="rounded-lg border border-info/20 bg-info/5 px-4 py-2.5">
            <span className="text-xs uppercase text-info">Sedang berjalan</span>
            <p className="text-xl font-bold text-info">{activeLeads}</p>
          </div>
          <div className="rounded-lg border border-success/20 bg-success/5 px-4 py-2.5">
            <span className="text-xs uppercase text-success">Jadi klien</span>
            <p className="text-xl font-bold text-success">{convertedLeads}</p>
          </div>
          <div className="rounded-lg border border-accent-text/40 bg-accent/5 px-4 py-2.5">
            <span className="text-xs uppercase text-accent-text">Perkiraan nilai</span>
            <p className="text-sm font-bold text-accent-text truncate">{formatIDR(totalPipelineValue)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Switch View Toggle */}
          <div className="flex items-center rounded-lg border border-border bg-surface p-1">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`rounded px-3 py-1 text-xs transition-colors ${
                viewMode === 'kanban'
                  ? 'bg-primary text-accent-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Papan
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`rounded px-3 py-1 text-xs transition-colors ${
                viewMode === 'list'
                  ? 'bg-primary text-accent-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Daftar
            </button>
          </div>

          <Button onClick={() => setIsCreateOpen(true)} className="shrink-0">
            + Tambah calon klien
          </Button>
        </div>
      </div>

      {/* FILTER & SEARCH */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari berdasarkan judul, nama kontak, perusahaan..."
            className="w-full text-sm"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            aria-label="Filter Status"
          >
            <option value="ALL">Semua Status</option>
            <option value="NEW">NEW</option>
            <option value="CONTACTED">CONTACTED</option>
            <option value="DISCUSSION">DISCUSSION</option>
            <option value="QUALIFIED">QUALIFIED</option>
            <option value="QUOTATION">QUOTATION</option>
            <option value="CONVERTED">CONVERTED</option>
            <option value="NOT_QUALIFIED">NOT QUALIFIED</option>
            <option value="LOST">LOST</option>
          </select>
        </div>
      </div>

      {/* MAIN VIEW: KANBAN OR LIST */}
      {filteredLeads.length === 0 ? (
        <EmptyState
          title="Tidak ada lead yang ditemukan."
          description={
            initialLeads.length === 0
              ? 'Mulai bangun peluang bisnis Anda dengan menambahkan lead prospek baru.'
              : 'Tidak ada data lead yang cocok dengan filter saat ini.'
          }
          actionLabel={initialLeads.length === 0 ? '+ Tambah Lead' : undefined}
          onAction={initialLeads.length === 0 ? () => setIsCreateOpen(true) : undefined}
        />
      ) : viewMode === 'kanban' ? (
        <>
          {/* 6 CANONICAL PIPELINE COLUMNS */}
          <div className="flex gap-4 overflow-x-auto pb-4">
            {PIPELINE_COLUMNS.map((col) => {
              const columnLeads = filteredLeads.filter((l) => l.status === col.status);

              return (
                <div
                  key={col.status}
                  className="flex min-h-[450px] w-64 shrink-0 flex-col rounded-lg border border-border bg-surface/40"
                >
                  {/* Column Header */}
                  <div className={`flex items-center justify-between border-b px-3 py-2.5 rounded-t-lg ${col.accentColor}`}>
                    <span className="text-xs font-bold tracking-wider">
                      {col.label}
                    </span>
                    <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-bold text-foreground">
                      {columnLeads.length}
                    </span>
                  </div>

                  {/* Column Body / Cards */}
                  <div className="flex-1 space-y-3 p-2.5 overflow-y-auto">
                    {columnLeads.map((lead) => (
                      <div
                        key={lead.id}
                        onClick={() => router.push(`/crm/leads/${lead.id}`)}
                        className="group cursor-pointer rounded-lg border border-border bg-surface p-3.5 space-y-2.5 hover:border-border transition-all shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-semibold text-foreground line-clamp-2 group-hover:text-accent-text transition-colors">
                            {lead.title}
                          </h4>
                        </div>

                        {isLeadOverdue(lead) && (
                          <div className="inline-flex items-center gap-1 rounded bg-warning/10 px-1.5 py-0.5 text-xs text-warning border border-warning/30">
                            Terlambat ditindaklanjuti
                          </div>
                        )}

                        <div className="text-xs text-muted-foreground space-y-0.5">
                          <div className="font-medium text-muted-foreground truncate">
                            {lead.contact_name}
                          </div>
                          {lead.company_name && (
                            <div className="truncate text-muted-foreground">{lead.company_name}</div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-border/50 pt-2 text-xs">
                          <span className="text-muted-foreground">{lead.source}</span>
                          {lead.estimated_value && (
                            <span className="font-semibold text-accent-text">
                              {formatIDR(lead.estimated_value)}
                            </span>
                          )}
                        </div>

                        {/* Quick stage action affordance */}
                        <div className="flex items-center justify-between border-t border-border/40 pt-1.5 text-xs">
                          <span className="text-muted-foreground">
                            {lead.follow_up_date ? `Tindak lanjut ${new Date(lead.follow_up_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}` : ''}
                          </span>
                          <Link
                            href={`/crm/leads/${lead.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-accent-text hover:underline"
                          >
                            Detail
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* TERMINAL LEADS SECTION */}
          {(notQualifiedLeads.length > 0 || lostLeads.length > 0) && (
            <div className="rounded-lg border border-border bg-surface/30 p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Sudah selesai
                </h3>
                <span className="text-xs text-muted-foreground">
                  Total: {notQualifiedLeads.length + lostLeads.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* NOT_QUALIFIED GROUP */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                    <span>Tidak cocok ({notQualifiedLeads.length})</span>
                  </div>
                  {notQualifiedLeads.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">Tidak ada lead NOT QUALIFIED.</p>
                  ) : (
                    <div className="space-y-2">
                      {notQualifiedLeads.map((lead) => (
                        <div
                          key={lead.id}
                          onClick={() => router.push(`/crm/leads/${lead.id}`)}
                          className="cursor-pointer rounded border border-border bg-surface p-2.5 hover:border-border transition-colors space-y-1 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-foreground line-clamp-1">{lead.title}</span>
                            <LeadStatusBadge status={lead.status} />
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {lead.contact_name} {lead.company_name ? `• ${lead.company_name}` : ''}
                          </div>
                          <div className="flex items-center justify-between pt-1 border-t border-border/40 text-xs">
                            <span className="text-muted-foreground">{lead.source}</span>
                            <Link
                              href={`/crm/leads/${lead.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-accent-text hover:underline"
                            >
                              Detail
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* LOST GROUP */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-danger">
                    <span>LOST ({lostLeads.length})</span>
                  </div>
                  {lostLeads.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">Tidak ada lead LOST.</p>
                  ) : (
                    <div className="space-y-2">
                      {lostLeads.map((lead) => (
                        <div
                          key={lead.id}
                          onClick={() => router.push(`/crm/leads/${lead.id}`)}
                          className="cursor-pointer rounded border border-border bg-surface p-2.5 hover:border-danger/50 transition-colors space-y-1 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-foreground line-clamp-1">{lead.title}</span>
                            <LeadStatusBadge status={lead.status} />
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {lead.contact_name} {lead.company_name ? `• ${lead.company_name}` : ''}
                          </div>
                          {lead.lost_reason && (
                            <div className="text-xs text-danger italic truncate">
                              &quot;{lead.lost_reason}&quot;
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-1 border-t border-border/40 text-xs">
                            <span className="text-muted-foreground">{lead.source}</span>
                            <Link
                              href={`/crm/leads/${lead.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-accent-text hover:underline"
                            >
                              Detail
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        /* LIST VIEW: DESKTOP TABLE + MOBILE STACKED CARDS */
        <>
          {/* Desktop Table View */}
          <div className="hidden rounded-lg border border-border bg-surface md:block overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border bg-surface/80">
                  <TableHead className="text-xs uppercase">Title / Lead</TableHead>
                  <TableHead className="text-xs uppercase">Contact & Company</TableHead>
                  <TableHead className="text-xs uppercase">Status</TableHead>
                  <TableHead className="text-xs uppercase">Sumber</TableHead>
                  <TableHead className="text-xs uppercase">Est. Value</TableHead>
                  <TableHead className="text-xs uppercase">Tindak lanjut</TableHead>
                  <TableHead className="text-right text-xs uppercase">Buka</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeads.map((lead) => (
                  <TableRow
                    key={lead.id}
                    onClick={() => router.push(`/crm/leads/${lead.id}`)}
                    className="cursor-pointer border-b border-border/50 hover:bg-surface/60 transition-colors"
                  >
                    <TableCell className="font-medium text-foreground py-3">
                      <div className="font-semibold text-sm">{lead.title}</div>
                      {lead.inbound_request_id && (
                        <span className="text-xs text-info">
                          (Origin: Inbound Request)
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="text-xs">
                      <div className="font-medium text-foreground">{lead.contact_name}</div>
                      <div className="text-muted-foreground text-xs">
                        {lead.company_name || lead.contact_email || lead.contact_phone || '-'}
                      </div>
                    </TableCell>

                    <TableCell>
                      <LeadStatusBadge status={lead.status} />
                    </TableCell>

                    <TableCell className="text-xs text-muted-foreground">
                      {lead.source}
                    </TableCell>

                    <TableCell className="text-xs font-medium text-foreground">
                      {formatIDR(lead.estimated_value)}
                    </TableCell>

                    <TableCell className="text-xs text-muted-foreground">
                      <div>{lead.follow_up_date || '-'}</div>
                      {isLeadOverdue(lead) && (
                        <span className="inline-block mt-0.5 rounded bg-warning/10 px-1.5 py-0.2 text-xs text-warning border border-warning/30">
                          Terlambat
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="text-right">
                      <Link
                        href={`/crm/leads/${lead.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center text-xs text-accent-text hover:underline"
                      >
                        Detail
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Stacked Lead Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredLeads.map((lead) => (
              <div
                key={lead.id}
                onClick={() => router.push(`/crm/leads/${lead.id}`)}
                className="cursor-pointer rounded-lg border border-border bg-surface p-4 space-y-2.5 hover:border-border transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-foreground text-sm line-clamp-2">
                      {lead.title}
                    </h4>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {lead.contact_name} {lead.company_name ? `• ${lead.company_name}` : ''}
                    </div>
                  </div>
                  <LeadStatusBadge status={lead.status} />
                </div>

                {isLeadOverdue(lead) && (
                  <div className="inline-flex items-center gap-1 rounded bg-warning/10 px-1.5 py-0.5 text-xs text-warning border border-warning/30">
                    Terlambat ditindaklanjuti
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between border-t border-border/50 pt-2 text-xs text-muted-foreground">
                  <span>Sumber: {lead.source}</span>
                  {lead.estimated_value && (
                    <span className="font-semibold text-accent-text">
                      {formatIDR(lead.estimated_value)}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-border/50 pt-2 text-xs text-muted-foreground">
                  <span>Tindak lanjut: {lead.follow_up_date || '-'}</span>
                  <Link
                    href={`/crm/leads/${lead.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-accent-text font-medium hover:underline"
                  >
                    Buka Detail
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* CREATE LEAD DIALOG */}
      <CreateLeadDialog
        isOpen={isCreateOpen}
        clients={clients}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
