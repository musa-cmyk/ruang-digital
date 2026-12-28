/**
 * @file apps/owner/src/components/crm/InboxDetailClient.tsx
 * @description Inbox Request 360 detail console: Message payload, Review/Reject actions, and Atomic Lead Conversion
 */

'use client';

import * as React from 'react';
import Link from 'next/link';
import { TrackingLink } from '@/components/tracking/TrackingLink';
import { Archive, Ban, Building2, Eye, Mail, MessageCircle, UserPlus } from 'lucide-react';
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
import { StartBrief } from '@/components/briefs/StartBrief';
import { RemoveRecord } from './RemoveRecord';
import { ConvertInboundDialog } from './ConvertInboundDialog';
import {
  markInboundReviewedAction,
  rejectInboundRequestAction,
  archiveInboundRequestAction,
} from '@/lib/crm/actions';

export interface InboxDetailClientProps {
  inbound: InboundRequestRead;
  clients: ClientRead[];
  siteUrl: string;
}

export function InboxDetailClient({
  inbound,
  clients,
  siteUrl,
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
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground flex items-center gap-1.5">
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
        <div className="rounded-md border border-danger/30 bg-danger/10 p-3 text-xs text-danger flex items-center justify-between">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="text-xs opacity-75 hover:opacity-100">✕</button>
        </div>
      )}
      {actionSuccess && (
        <div className="rounded-md border border-success/30 bg-success/10 p-3 text-xs text-success flex items-center justify-between">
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
              <Badge variant="outline" className="text-xs text-muted-foreground">
                Sumber: {inbound.source}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              {inbound.company_name && (
                <span className="text-foreground font-semibold"><Building2 className="mr-1.5 inline size-4" aria-hidden="true" />{inbound.company_name}</span>
              )}
              {inbound.sender_email && (
                <a
                  href={`mailto:${inbound.sender_email}`}
                  className="text-foreground hover:text-accent-text transition-colors"
                >
                  <Mail className="mr-1.5 inline size-4" aria-hidden="true" />{inbound.sender_email}
                </a>
              )}
              {inbound.sender_phone && (
                <a
                  href={`https://wa.me/${inbound.sender_phone.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground hover:text-success transition-colors"
                >
                  <MessageCircle className="mr-1.5 inline size-4" aria-hidden="true" />{inbound.sender_phone}
                </a>
              )}
            </div>

            {/* Linked Converted Lead indicator */}
            {inbound.converted_lead_id && (
              <div className="pt-2">
                <Link
                  href={`/crm/leads/${inbound.converted_lead_id}`}
                  className="inline-flex items-center gap-1.5 text-xs text-success hover:underline"
                >
                  <span>✓ Telah Dikonversi Menjadi Lead:</span> {inbound.converted_lead_id.slice(0, 8)}... →
                </Link>
              </div>
            )}
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {inbound.status !== 'ARCHIVED' && inbound.status !== 'REJECTED' && <StartBrief kind="inbox" id={inbound.id} />}
            {isConvertible && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsConvertOpen(true)}
              >
                <UserPlus aria-hidden="true" />
                Jadikan lead
              </Button>
            )}

            {inbound.status === 'NEW' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-info/40 text-info hover:bg-info/10 text-xs"
                onClick={() => setIsReviewConfirmOpen(true)}
              >
                <Eye aria-hidden="true" />
                Tandai ditinjau
              </Button>
            )}

            {isConvertible && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-danger/40 text-danger hover:bg-danger/10 text-xs"
                onClick={() => setIsRejectConfirmOpen(true)}
              >
                <Ban aria-hidden="true" />
                Tolak
              </Button>
            )}

            {inbound.status !== 'ARCHIVED' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-border text-muted-foreground hover:text-foreground text-xs"
                onClick={() => setIsArchiveConfirmOpen(true)}
              >
                <Archive aria-hidden="true" />
                Arsipkan
              </Button>
            )}
            {inbound.status === 'ARCHIVED' && <RemoveRecord kind="inbound_requests" id={inbound.id} name={`pesan dari ${inbound.sender_name}`} />}
          </div>
        </div>
      </div>

      {inbound.status !== 'REJECTED' && inbound.status !== 'ARCHIVED' && (
        <section className="space-y-3 rounded-lg border border-border bg-surface p-5">
          <div><h2 className="font-semibold text-foreground">Formulir lengkap</h2><p className="mt-1 text-sm text-muted-foreground">Kirim ini kalau dia sudah cocok dan mau lanjut. Jawabannya langsung mengisi Rancangan, dan kamu mendapat kabar di Telegram.</p></div>
          <TrackingLink form siteUrl={siteUrl} token={inbound.tracking_token} phone={inbound.sender_phone} message={`Halo ${inbound.sender_name}, senang kebutuhanmu cocok dengan kami. Supaya rancangannya pas, tolong isi formulir ini. Yang belum tahu boleh dikosongkan:`} />
        </section>
      )}
      {inbound.status !== 'REJECTED' && inbound.status !== 'ARCHIVED' && (
        <section className="space-y-3 rounded-lg border border-border bg-surface p-5">
          <div><h2 className="font-semibold text-foreground">Tautan pantau untuk klien</h2><p className="mt-1 text-sm text-muted-foreground">Satu tautan dari sekarang sampai proyeknya selesai. Statusnya ikut berubah sendiri.</p></div>
          <TrackingLink siteUrl={siteUrl} token={inbound.tracking_token} phone={inbound.sender_phone} message={`Halo ${inbound.sender_name}, kebutuhanmu sudah kami terima. Sampai mana prosesnya bisa kamu lihat di sini:`} />
        </section>
      )}

      {/* DETAIL CONTENT */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Message Content */}
        <div className="space-y-6 md:col-span-2">
          <div className="rounded-lg border border-border bg-surface p-5 space-y-4">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              Isi Formulir / Pesan Masuk
            </h3>
            <div className="text-sm text-foreground whitespace-pre-wrap rounded-md bg-background/60 p-4 border border-border/50 font-sans leading-relaxed">
              {inbound.message || <span className="italic text-muted-foreground">Tidak ada pesan teks yang disertakan dalam permohonan ini.</span>}
            </div>

            {/* Custom Form Raw Payload if any */}
            {inbound.raw_payload && Object.keys(inbound.raw_payload).length > 0 && (
              <div className="pt-2">
                <details className="group rounded-md border border-border/60 bg-surface/30 p-2.5 text-xs">
                  <summary className="cursor-pointer text-xs uppercase text-muted-foreground hover:text-foreground select-none">
                    Data teknis
                  </summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded bg-background p-3 text-xs text-muted-foreground border border-border/50">
                    {JSON.stringify(inbound.raw_payload, null, 2)}
                  </pre>
                </details>
              </div>
            )}
          </div>
        </div>

        {/* Audit & System Metadata */}
        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-surface p-5 space-y-3 text-xs text-muted-foreground">
            <h3 className="text-xs font-semibold text-foreground border-b border-border pb-2 font-sans">
              Catatan sistem
            </h3>
            <div>
              <span>Request ID:</span>
              <p className="text-foreground truncate">{inbound.id}</p>
            </div>
            <div>
              <span>Diterima:</span>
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
