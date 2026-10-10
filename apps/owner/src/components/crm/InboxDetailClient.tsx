/**
 * @file apps/owner/src/components/crm/InboxDetailClient.tsx
 * @description Inbox Request 360 detail console: Message payload, Review/Reject actions, and Atomic Lead Conversion
 */

'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@ruang-digital/ui/components/button';
import { Badge } from '@ruang-digital/ui/components/badge';
import type {
  InboundRequestRead,
  ClientRead,
} from '@ruang-digital/types';
import { InboundStatusBadge } from './StatusBadge';
import { ConflictAlert } from './ConflictAlert';
import { ConfirmModal } from './ConfirmModal';
import { ConvertInboundDialog } from './ConvertInboundDialog';
import {
  markInboundReviewedAction,
  rejectInboundRequestAction,
  archiveInboundRequestAction,
} from '@/lib/crm/actions';

export interface InboxDetailClientProps {
  inbound: InboundRequestRead;
  clients: ClientRead[];
}

export function InboxDetailClient({
  inbound,
  clients,
}: InboxDetailClientProps) {
  const router = useRouter();

  // Modals & States
  const [isConvertOpen, setIsConvertOpen] = React.useState(false);
  const [isReviewConfirmOpen, setIsReviewConfirmOpen] = React.useState(false);
  const [isRejectConfirmOpen, setIsRejectConfirmOpen] = React.useState(false);
  const [isArchiveConfirmOpen, setIsArchiveConfirmOpen] = React.useState(false);

  // Loading & Error States
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [conflictError, setConflictError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = React.useState<string | null>(null);

  const isConvertible = inbound.status === 'NEW' || inbound.status === 'REVIEWED';

  // Mark Reviewed
  const handleMarkReviewed = async () => {
    setActionError(null);
    setConflictError(null);
    setIsSubmitting(true);
    try {
      const res = await markInboundReviewedAction(inbound.id);
      if (!res.success) {
        if (res.error.code === 'CONFLICT') {
          setConflictError(res.error.message);
        } else {
          setActionError(res.error.message);
        }
        return;
      }
      setIsReviewConfirmOpen(false);
      setActionSuccess('Permintaan telah ditandai REVIEWED.');
      router.refresh();
    } catch {
      setActionError('Gagal menandai reviewed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reject Request
  const handleReject = async () => {
    setActionError(null);
    setConflictError(null);
    setIsSubmitting(true);
    try {
      const res = await rejectInboundRequestAction(inbound.id);
      if (!res.success) {
        if (res.error.code === 'CONFLICT') {
          setConflictError(res.error.message);
        } else {
          setActionError(res.error.message);
        }
        return;
      }
      setIsRejectConfirmOpen(false);
      setActionSuccess('Permintaan telah ditandai REJECTED.');
      router.refresh();
    } catch {
      setActionError('Gagal menolak permintaan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Archive Request
  const handleArchive = async () => {
    setActionError(null);
    setConflictError(null);
    setIsSubmitting(true);
    try {
      const res = await archiveInboundRequestAction(inbound.id);
      if (!res.success) {
        if (res.error.code === 'CONFLICT') {
          setConflictError(res.error.message);
        } else {
          setActionError(res.error.message);
        }
        return;
      }
      setIsArchiveConfirmOpen(false);
      setActionSuccess('Permintaan telah diarsipkan.');
      router.refresh();
    } catch {
      setActionError('Gagal mengarsipkan permintaan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
        <Link href="/inbox" className="hover:text-foreground">
          Inbox
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold truncate max-w-sm">
          {inbound.sender_name}
        </span>
      </nav>

      {/* Conflicts & Alerts */}
      {conflictError && (
        <ConflictAlert message={conflictError} onReload={() => router.refresh()} />
      )}
      {actionError && (
        <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-center justify-between">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="text-xs opacity-75 hover:opacity-100">✕</button>
        </div>
      )}
      {actionSuccess && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center justify-between">
          <span>{actionSuccess}</span>
          <button type="button" onClick={() => setActionSuccess(null)} className="text-xs opacity-75 hover:opacity-100">✕</button>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="rounded-lg border border-border bg-surface p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {inbound.sender_name}
              </h1>
              <InboundStatusBadge status={inbound.status} />
              <Badge variant="outline" className="font-mono text-[11px] text-muted-foreground">
                Source: {inbound.source}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              {inbound.company_name && (
                <span className="text-foreground font-semibold">🏢 {inbound.company_name}</span>
              )}
              {inbound.sender_email && (
                <a
                  href={`mailto:${inbound.sender_email}`}
                  className="font-mono text-foreground hover:text-primary transition-colors"
                >
                  ✉ {inbound.sender_email}
                </a>
              )}
              {inbound.sender_phone && (
                <a
                  href={`https://wa.me/${inbound.sender_phone.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-foreground hover:text-emerald-400 transition-colors"
                >
                  ✆ {inbound.sender_phone}
                </a>
              )}
            </div>

            {/* Linked Converted Lead indicator */}
            {inbound.converted_lead_id && (
              <div className="pt-2">
                <Link
                  href={`/crm/leads/${inbound.converted_lead_id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400 hover:underline"
                >
                  <span>✓ Telah Dikonversi Menjadi Lead:</span> {inbound.converted_lead_id.slice(0, 8)}... →
                </Link>
              </div>
            )}
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isConvertible && (
              <Button
                type="button"
                className="bg-[#B7F34A] text-black hover:bg-[#a6e03d] font-semibold text-xs"
                onClick={() => setIsConvertOpen(true)}
              >
                Convert → Lead
              </Button>
            )}

            {inbound.status === 'NEW' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-sky-500/40 text-sky-400 hover:bg-sky-500/10 text-xs"
                onClick={() => setIsReviewConfirmOpen(true)}
              >
                Tandai Reviewed
              </Button>
            )}

            {isConvertible && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-rose-500/40 text-rose-400 hover:bg-rose-500/10 text-xs"
                onClick={() => setIsRejectConfirmOpen(true)}
              >
                Tolak (Reject)
              </Button>
            )}

            {inbound.status !== 'ARCHIVED' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-slate-700 text-slate-400 hover:text-foreground text-xs"
                onClick={() => setIsArchiveConfirmOpen(true)}
              >
                Arsipkan
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* DETAIL CONTENT */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Message Content */}
        <div className="space-y-6 md:col-span-2">
          <div className="rounded-lg border border-border bg-surface p-5 space-y-4">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              Isi Formulir / Pesan Masuk
            </h3>
            <div className="text-xs text-foreground whitespace-pre-wrap rounded-md bg-background/60 p-4 border border-border/50 font-sans leading-relaxed">
              {inbound.message || <span className="italic text-muted-foreground">Tidak ada pesan teks yang disertakan dalam permohonan ini.</span>}
            </div>

            {/* Custom Form Raw Payload if any */}
            {inbound.raw_payload && Object.keys(inbound.raw_payload).length > 0 && (
              <div className="pt-2">
                <details className="group rounded-md border border-border/60 bg-surface/30 p-2.5 text-xs">
                  <summary className="cursor-pointer font-mono text-[11px] uppercase text-muted-foreground hover:text-foreground select-none">
                    Developer payload
                  </summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded bg-[#080B10] p-3 text-[11px] font-mono text-slate-300 border border-border/50">
                    {JSON.stringify(inbound.raw_payload, null, 2)}
                  </pre>
                </details>
              </div>
            )}
          </div>
        </div>

        {/* Audit & System Metadata */}
        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-surface p-5 space-y-3 text-[11px] font-mono text-muted-foreground">
            <h3 className="text-xs font-semibold text-foreground border-b border-border pb-2 font-sans">
              Metadata Intake
            </h3>
            <div>
              <span>Request ID:</span>
              <p className="text-foreground truncate">{inbound.id}</p>
            </div>
            <div>
              <span>Diterima (Received):</span>
              <p className="text-foreground">
                {new Date(inbound.created_at).toLocaleString('id-ID')}
              </p>
            </div>
            <div>
              <span>Terakhir Diperbarui:</span>
              <p className="text-foreground">
                {new Date(inbound.updated_at).toLocaleString('id-ID')}
              </p>
            </div>
            {inbound.converted_client_id && (
              <div>
                <span>Converted Client ID:</span>
                <p className="text-foreground truncate">{inbound.converted_client_id}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CONVERT DIALOG */}
      {isConvertOpen && (
        <ConvertInboundDialog
          isOpen={isConvertOpen}
          inbound={inbound}
          clients={clients}
          onClose={() => setIsConvertOpen(false)}
          onSuccess={() => router.refresh()}
        />
      )}

      {/* CONFIRM REVIEW MODAL */}
      <ConfirmModal
        isOpen={isReviewConfirmOpen}
        title="Tandai Permintaan Telah Ditinjau?"
        description="Status permintaan akan diperbarui ke REVIEWED menandakan PIC telah membaca rincian intake."
        confirmLabel="Tandai Reviewed"
        variant="primary"
        isLoading={isSubmitting}
        onConfirm={handleMarkReviewed}
        onCancel={() => setIsReviewConfirmOpen(false)}
      />

      {/* CONFIRM REJECT MODAL */}
      <ConfirmModal
        isOpen={isRejectConfirmOpen}
        title="Tolak Permintaan Masuk?"
        description="Apakah Anda yakin ingin menolak intake ini? Status akan diperbarui ke REJECTED dan tidak dapat dikonversi ke Lead."
        confirmLabel="Tolak Permintaan"
        variant="danger"
        isLoading={isSubmitting}
        onConfirm={handleReject}
        onCancel={() => setIsRejectConfirmOpen(false)}
      />

      {/* CONFIRM ARCHIVE MODAL */}
      <ConfirmModal
        isOpen={isArchiveConfirmOpen}
        title="Arsipkan Permintaan Masuk?"
        description="Apakah Anda yakin ingin memindahkan item ini ke arsip?"
        confirmLabel="Arsipkan"
        variant="warning"
        isLoading={isSubmitting}
        onConfirm={handleArchive}
        onCancel={() => setIsArchiveConfirmOpen(false)}
      />
    </div>
  );
}
