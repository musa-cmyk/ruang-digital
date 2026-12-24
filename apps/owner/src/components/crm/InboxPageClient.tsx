/**
 * @file apps/owner/src/components/crm/InboxPageClient.tsx
 * @description Interactive Inbox / Inbound Requests list, metrics, status tabs, review & conversion actions
 */

'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@ruang-digital/ui/components/button';
import { Input } from '@ruang-digital/ui/components/input';
import { Badge } from '@ruang-digital/ui/components/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@ruang-digital/ui/components/table';
import type {
  InboundRequestRead,
  InboundRequestStatus,
  ClientRead,
} from '@ruang-digital/types';
import { InboundStatusBadge } from './StatusBadge';
import { EmptyState } from './EmptyState';
import { ConflictAlert } from './ConflictAlert';
import { ConfirmModal } from './ConfirmModal';
import { ConvertInboundDialog } from './ConvertInboundDialog';
import {
  markInboundReviewedAction,
  rejectInboundRequestAction,
  archiveInboundRequestAction,
} from '@/lib/crm/actions';

export interface InboxPageClientProps {
  initialInbounds: InboundRequestRead[];
  clients: ClientRead[];
}

const STATUS_TABS: { status: 'ALL' | InboundRequestStatus; label: string }[] = [
  { status: 'ALL', label: 'Semua' },
  { status: 'NEW', label: 'Baru' },
  { status: 'REVIEWED', label: 'Sudah dibaca' },
  { status: 'CONVERTED', label: 'Jadi lead' },
  { status: 'REJECTED', label: 'Ditolak' },
  { status: 'ARCHIVED', label: 'Diarsipkan' },
];

export function InboxPageClient({
  initialInbounds,
  clients,
}: InboxPageClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<'ALL' | InboundRequestStatus>('ALL');
  const [searchQuery, setSearchQuery] = React.useState('');

  // Conflict / error tracking
  const [conflictError, setConflictError] = React.useState<string | null>(null);
  const [generalError, setGeneralError] = React.useState<string | null>(null);

  // Conversion Dialog State
  const [convertingInbound, setConvertingInbound] = React.useState<InboundRequestRead | null>(null);

  // Review / Reject Confirmation
  const [reviewingId, setReviewingId] = React.useState<string | null>(null);
  const [rejectingId, setRejectingId] = React.useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = React.useState(false);

  // Metrics
  const totalCount = initialInbounds.length;
  const newCount = initialInbounds.filter((i) => i.status === 'NEW').length;
  const reviewedCount = initialInbounds.filter((i) => i.status === 'REVIEWED').length;
  const convertedCount = initialInbounds.filter((i) => i.status === 'CONVERTED').length;

  // Filter inbounds
  const filteredInbounds = React.useMemo(() => {
    return initialInbounds.filter((item) => {
      if (activeTab !== 'ALL' && item.status !== activeTab) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = item.sender_name.toLowerCase().includes(query);
        const matchCompany = item.company_name ? item.company_name.toLowerCase().includes(query) : false;
        const matchEmail = item.sender_email ? item.sender_email.toLowerCase().includes(query) : false;
        const matchMsg = item.message ? item.message.toLowerCase().includes(query) : false;
        if (!matchName && !matchCompany && !matchEmail && !matchMsg) return false;
      }
      return true;
    });
  }, [initialInbounds, activeTab, searchQuery]);

  // Action Handlers
  const handleMarkReviewed = async (id: string) => {
    setConflictError(null);
    setGeneralError(null);
    setIsActionLoading(true);
    try {
      const res = await markInboundReviewedAction(id);
      if (!res.success) {
        if (res.error.code === 'CONFLICT') {
          setConflictError(res.error.message);
        } else {
          setGeneralError(res.error.message);
        }
        return;
      }
      setReviewingId(null);
      router.refresh();
    } catch {
      setGeneralError('Gagal menandai reviewed.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleReject = async (id: string) => {
    setConflictError(null);
    setGeneralError(null);
    setIsActionLoading(true);
    try {
      const res = await rejectInboundRequestAction(id);
      if (!res.success) {
        if (res.error.code === 'CONFLICT') {
          setConflictError(res.error.message);
        } else {
          setGeneralError(res.error.message);
        }
        return;
      }
      setRejectingId(null);
      router.refresh();
    } catch {
      setGeneralError('Gagal menolak permintaan.');
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Conflicts & Alerts */}
      {conflictError && (
        <ConflictAlert message={conflictError} onReload={() => router.refresh()} />
      )}
      {generalError && (
        <div className="rounded-md border border-danger/30 bg-danger/10 p-3 text-xs text-danger flex items-center justify-between">
          <span>{generalError}</span>
          <button type="button" onClick={() => setGeneralError(null)} className="text-xs opacity-75 hover:opacity-100">✕</button>
        </div>
      )}

      {/* METRICS */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-surface px-4 py-2.5">
          <span className="text-xs uppercase text-muted-foreground">Total Inbounds</span>
          <p className="text-xl font-bold text-foreground">{totalCount}</p>
        </div>
        <div className="rounded-lg border border-accent-text/40 bg-accent/5 px-4 py-2.5">
          <span className="text-xs uppercase text-accent-text">Perlu Review</span>
          <p className="text-xl font-bold text-accent-text">{newCount}</p>
        </div>
        <div className="rounded-lg border border-info/20 bg-info/5 px-4 py-2.5">
          <span className="text-xs uppercase text-info">Reviewed</span>
          <p className="text-xl font-bold text-info">{reviewedCount}</p>
        </div>
        <div className="rounded-lg border border-success/20 bg-success/5 px-4 py-2.5">
          <span className="text-xs uppercase text-success">Jadi calon klien</span>
          <p className="text-xl font-bold text-success">{convertedCount}</p>
        </div>
      </div>

      {/* TABS & SEARCH */}
      <div className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Inbox Status Tabs" className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const isActive = activeTab === tab.status;
            return (
              <button
                key={tab.status}
                type="button"
                onClick={() => setActiveTab(tab.status)}
                className={`rounded-md px-3 py-1.5 text-xs transition-colors ${
                  isActive
                    ? 'bg-primary text-accent-foreground font-semibold'
                    : 'border border-border bg-surface text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="w-full sm:w-72">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari pengirim, email, pesan..."
            className="text-xs"
          />
        </div>
      </div>

      {/* INBOX VIEW: DESKTOP TABLE + MOBILE CARDS */}
      {filteredInbounds.length === 0 ? (
        <EmptyState
          title="Inbox kosong."
          description={
            initialInbounds.length === 0
              ? 'Belum ada formulir kontak atau permintaan masuk dari calon klien.'
              : 'Tidak ada permintaan yang sesuai dengan filter yang dipilih.'
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden rounded-lg border border-border bg-surface md:block overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border bg-surface/80">
                  <TableHead className="text-xs uppercase w-[20%]">Sender / Org</TableHead>
                  <TableHead className="text-xs uppercase w-[12%]">Status</TableHead>
                  <TableHead className="text-xs uppercase w-[10%]">Sumber</TableHead>
                  <TableHead className="text-xs uppercase w-[24%]">Message Preview</TableHead>
                  <TableHead className="text-xs uppercase w-[10%]">Received</TableHead>
                  <TableHead className="text-right text-xs uppercase w-[24%]">Buka</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInbounds.map((item) => {
                  const isConvertible = item.status === 'NEW' || item.status === 'REVIEWED';
                  const receivedDate = new Date(item.created_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });

                  return (
                    <TableRow
                      key={item.id}
                      onClick={() => router.push(`/inbox/${item.id}`)}
                      className="cursor-pointer border-b border-border/50 hover:bg-surface/60 transition-colors"
                    >
                      <TableCell className="font-medium text-foreground py-3.5">
                        <div className="font-semibold text-sm">{item.sender_name}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {item.company_name || item.sender_email || item.sender_phone || '-'}
                        </div>
                      </TableCell>

                      <TableCell>
                        <InboundStatusBadge status={item.status} />
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">
                        {item.source}
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">
                        <p className="line-clamp-2 max-w-sm">
                          {item.message || <span className="italic text-muted-foreground">Tidak ada pesan terlampir.</span>}
                        </p>
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">
                        {receivedDate}
                      </TableCell>

                      <TableCell className="text-right">
                        <div
                          className="inline-flex items-center gap-1.5 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isConvertible && (
                            <Button
                              size="sm"
                              className="bg-accent text-accent-foreground hover:bg-accent/85 text-xs h-7 px-2"
                              onClick={() => setConvertingInbound(item)}
                            >
                              Jadikan lead
                            </Button>
                          )}
                          {item.status === 'NEW' && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-info/40 text-info hover:bg-info/10 text-xs h-7 px-2"
                              onClick={() => setReviewingId(item.id)}
                              disabled={isActionLoading}
                            >
                              Tandai ditinjau
                            </Button>
                          )}
                          {isConvertible && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-danger/40 text-danger hover:bg-danger/10 text-xs h-7 px-2"
                              onClick={() => setRejectingId(item.id)}
                              disabled={isActionLoading}
                            >
                              Tolak
                            </Button>
                          )}
                          <Link
                            href={`/inbox/${item.id}`}
                            className="text-xs text-accent-text hover:underline px-1"
                          >
                            Detail
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Stacked Inbound Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredInbounds.map((item) => {
              const isConvertible = item.status === 'NEW' || item.status === 'REVIEWED';
              const receivedDate = new Date(item.created_at).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              });

              return (
                <div
                  key={item.id}
                  onClick={() => router.push(`/inbox/${item.id}`)}
                  className="cursor-pointer rounded-lg border border-border bg-surface p-4 space-y-3 hover:border-border transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-foreground text-sm">
                        {item.sender_name}
                      </h4>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {item.company_name || item.sender_email || item.sender_phone || '-'}
                      </div>
                    </div>
                    <InboundStatusBadge status={item.status} />
                  </div>

                  <div className="text-xs text-muted-foreground flex items-center justify-between">
                    <span>Source: {item.source}</span>
                    <span>{receivedDate}</span>
                  </div>

                  {item.message && (
                    <p className="text-xs text-muted-foreground line-clamp-2 bg-surface/50 rounded p-2 border border-border/40">
                      {item.message}
                    </p>
                  )}

                  <div
                    className="flex flex-wrap items-center justify-end gap-2 border-t border-border/50 pt-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {item.status === 'NEW' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-info/40 text-info hover:bg-info/10 text-xs h-7 px-2"
                        onClick={() => setReviewingId(item.id)}
                        disabled={isActionLoading}
                      >
                        Tandai ditinjau
                      </Button>
                    )}
                    {isConvertible && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-danger/40 text-danger hover:bg-danger/10 text-xs h-7 px-2"
                        onClick={() => setRejectingId(item.id)}
                        disabled={isActionLoading}
                      >
                        Tolak
                      </Button>
                    )}
                    {isConvertible && (
                      <Button
                        size="sm"
                        className="bg-accent text-accent-foreground hover:bg-accent/85 text-xs h-7 px-2"
                        onClick={() => setConvertingInbound(item)}
                      >
                        Jadikan lead
                      </Button>
                    )}
                    <Link
                      href={`/inbox/${item.id}`}
                      className="text-xs text-accent-text hover:underline px-1"
                    >
                      Detail
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* CONVERT DIALOG */}
      {convertingInbound && (
        <ConvertInboundDialog
          isOpen={Boolean(convertingInbound)}
          inbound={convertingInbound}
          clients={clients}
          onClose={() => setConvertingInbound(null)}
          onSuccess={() => router.refresh()}
        />
      )}

      {/* CONFIRM REVIEW MODAL */}
      <ConfirmModal
        isOpen={Boolean(reviewingId)}
        title="Tandai Permintaan Ditinjau?"
        description="Status permintaan masuk ini akan diperbarui ke REVIEWED."
        confirmLabel="Tandai Reviewed"
        variant="primary"
        isLoading={isActionLoading}
        onConfirm={() => reviewingId && handleMarkReviewed(reviewingId)}
        onCancel={() => setReviewingId(null)}
      />

      {/* CONFIRM REJECT MODAL */}
      <ConfirmModal
        isOpen={Boolean(rejectingId)}
        title="Tolak Permintaan Masuk?"
        description="Apakah Anda yakin ingin menolak intake ini? Status akan diperbarui ke REJECTED."
        confirmLabel="Tolak Permintaan"
        variant="danger"
        isLoading={isActionLoading}
        onConfirm={() => rejectingId && handleReject(rejectingId)}
        onCancel={() => setRejectingId(null)}
      />
    </div>
  );
}
