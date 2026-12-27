/**
 * @file apps/owner/src/components/crm/LeadDetailClient.tsx
 * @description Lead 360 interactive console: Stage Pipeline, Edit Form, Status Transitions & Client Linkage
 */

'use client';

import * as React from 'react';
import Link from 'next/link';
import { Mail, MessageCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@ruang-digital/ui/components/button';
import { Input } from '@ruang-digital/ui/components/input';
import { Textarea } from '@ruang-digital/ui/components/textarea';
import { Field, FieldLabel } from '@ruang-digital/ui/components/field';
import { Badge } from '@ruang-digital/ui/components/badge';
import type {
  LeadRead,
  LeadStatus,
  LeadSource,
  ClientRead,
  UpdateLeadInput,
} from '@ruang-digital/types';
import {
  updateLeadAction,
  changeLeadStatusAction,
  archiveLeadAction,
  reactivateLeadAction,
} from '@/lib/crm/actions';
import { LeadStatusBadge } from './StatusBadge';
import { ConflictAlert } from './ConflictAlert';
import { ConfirmModal } from './ConfirmModal';
import { StartBrief } from '@/components/briefs/StartBrief';
import { RemoveRecord } from './RemoveRecord';

function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface LeadDetailClientProps {
  lead: LeadRead;
  clients: ClientRead[];
}

const CANONICAL_STEPS: LeadStatus[] = [
  'NEW',
  'CONTACTED',
  'DISCUSSION',
  'QUALIFIED',
  'QUOTATION',
  'CONVERTED',
];

export function LeadDetailClient({ lead, clients }: LeadDetailClientProps) {
  const router = useRouter();

  // Modals & States
  const [isEditOpen, setIsEditOpen] = React.useState(false);
  const [isArchiveConfirmOpen, setIsArchiveConfirmOpen] = React.useState(false);
  const [isReactivateConfirmOpen, setIsReactivateConfirmOpen] = React.useState(false);

  // Transition modal
  const [targetTransitionStatus, setTargetTransitionStatus] = React.useState<LeadStatus | null>(null);
  const [lostReasonInput, setLostReasonInput] = React.useState('');

  // Form loading & errors
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [conflictError, setConflictError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = React.useState<string | null>(null);

  // Edit Lead Form State
  const [leadForm, setLeadForm] = React.useState<{
    title: string;
    contact_name: string;
    contact_email: string;
    contact_phone: string;
    company_name: string;
    source: LeadSource;
    client_id: string;
    estimated_value: string;
    follow_up_date: string;
    notes: string;
  }>({
    title: lead.title,
    contact_name: lead.contact_name,
    contact_email: lead.contact_email || '',
    contact_phone: lead.contact_phone || '',
    company_name: lead.company_name || '',
    source: lead.source,
    client_id: lead.client_id || '',
    estimated_value: lead.estimated_value ? String(lead.estimated_value) : '',
    follow_up_date: lead.follow_up_date || '',
    notes: lead.notes || '',
  });

  const formatIDR = (val?: number | null) => {
    if (val === null || val === undefined) return '-';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const linkedClient = clients.find((c) => c.id === lead.client_id);

  // Handle Edit Lead Submit
  const handleUpdateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setConflictError(null);

    if (!leadForm.title.trim()) {
      setActionError('Judul lead wajib diisi.');
      return;
    }
    if (!leadForm.contact_name.trim()) {
      setActionError('Nama kontak wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: UpdateLeadInput = {
        title: leadForm.title.trim(),
        contact_name: leadForm.contact_name.trim(),
        contact_email: leadForm.contact_email.trim() || null,
        contact_phone: leadForm.contact_phone.trim() || null,
        company_name: leadForm.company_name.trim() || null,
        source: leadForm.source,
        client_id: leadForm.client_id ? leadForm.client_id : null,
        estimated_value: leadForm.estimated_value ? Number(leadForm.estimated_value) : null,
        follow_up_date: leadForm.follow_up_date ? leadForm.follow_up_date : null,
        notes: leadForm.notes.trim() || null,
      };

      const res = await updateLeadAction(lead.id, payload);
      if (!res.success) {
        if (res.error.code === 'CONFLICT') {
          setConflictError(res.error.message);
        } else {
          setActionError(res.error.message);
        }
        return;
      }

      setIsEditOpen(false);
      setActionSuccess('Informasi lead berhasil diperbarui.');
      router.refresh();
    } catch {
      setActionError('Gagal memperbarui lead.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Safe Transition Trigger
  const handleTransitionSubmit = async () => {
    if (!targetTransitionStatus) return;
    setActionError(null);
    setConflictError(null);

    if (targetTransitionStatus === 'LOST' && !lostReasonInput.trim()) {
      setActionError('Alasan penolakan (Lost Reason) wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await changeLeadStatusAction(
        lead.id,
        targetTransitionStatus,
        targetTransitionStatus === 'LOST' ? lostReasonInput.trim() : undefined
      );

      if (!res.success) {
        if (res.error.code === 'CONFLICT') {
          setConflictError(res.error.message);
        } else {
          setActionError(res.error.message);
        }
        return;
      }

      setTargetTransitionStatus(null);
      setLostReasonInput('');
      setActionSuccess(`Status lead berhasil diperbarui ke ${targetTransitionStatus}.`);
      router.refresh();
    } catch {
      setActionError('Gagal memperbarui status lead.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Archive / Reactivate
  const handleArchive = async () => {
    setActionError(null);
    setConflictError(null);
    setIsSubmitting(true);
    try {
      const res = await archiveLeadAction(lead.id);
      if (!res.success) {
        if (res.error.code === 'CONFLICT') {
          setConflictError(res.error.message);
        } else {
          setActionError(res.error.message);
        }
        return;
      }
      setIsArchiveConfirmOpen(false);
      setActionSuccess('Lead telah diarsipkan.');
      router.refresh();
    } catch {
      setActionError('Gagal mengarsipkan lead.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReactivate = async () => {
    setActionError(null);
    setConflictError(null);
    setIsSubmitting(true);
    try {
      const res = await reactivateLeadAction(lead.id);
      if (!res.success) {
        if (res.error.code === 'CONFLICT') {
          setConflictError(res.error.message);
        } else {
          setActionError(res.error.message);
        }
        return;
      }
      setIsReactivateConfirmOpen(false);
      setActionSuccess('Lead berhasil diaktifkan kembali.');
      router.refresh();
    } catch {
      setActionError('Gagal mengaktifkan kembali lead.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Current Step Index in canonical pipeline
  const currentStepIndex = CANONICAL_STEPS.indexOf(lead.status);

  // Overdue follow-up check using local browser calendar date
  const localToday = getLocalDateString();
  const isOverdue =
    Boolean(lead.follow_up_date) &&
    lead.follow_up_date! < localToday &&
    !['CONVERTED', 'LOST', 'NOT_QUALIFIED'].includes(lead.status);

  return (
    <div className="space-y-6">
      {/* Breadcrumb navigation */}
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground flex items-center gap-1.5">
        <Link href="/crm/leads" className="hover:text-foreground">
          Calon klien
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold truncate max-w-sm">{lead.title}</span>
      </nav>

      {/* Conflict / General Alerts */}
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
              <h1 className="text-2xl font-bold tracking-tight text-foreground">{lead.title}</h1>
              <LeadStatusBadge status={lead.status} />
              <Badge variant="outline" className="text-xs text-muted-foreground">
                Sumber: {lead.source}
              </Badge>
              {isOverdue && (
                <Badge
                  variant="outline"
                  className="border-warning/50 bg-warning/10 text-warning text-xs tracking-wider"
                >
                  Terlambat ditindaklanjuti
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="text-foreground font-medium">PIC: {lead.contact_name}</span>
              {lead.company_name && <span>• {lead.company_name}</span>}
              {lead.contact_email && <span className="font-mono"><Mail className="mr-1.5 inline size-4" aria-hidden="true" />{lead.contact_email}</span>}
              {lead.contact_phone && <span className="font-mono"><MessageCircle className="mr-1.5 inline size-4" aria-hidden="true" />{lead.contact_phone}</span>}
            </div>

            {lead.inbound_request_id && (
              <div className="pt-1">
                <Link
                  href={`/inbox/${lead.inbound_request_id}`}
                  className="inline-flex items-center gap-1.5 text-xs text-info hover:underline"
                >
                  <span>↳ Asal Inbox Request:</span> {lead.inbound_request_id.slice(0, 8)}... →
                </Link>
              </div>
            )}
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!lead.archived_at && <StartBrief kind="lead" id={lead.id} />}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditOpen(true)}
            >
              Edit Lead
            </Button>

            {!lead.archived_at ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-border text-muted-foreground hover:text-danger hover:border-danger/40"
                onClick={() => setIsArchiveConfirmOpen(true)}
              >
                Arsipkan
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-success/40 text-success hover:bg-success/10"
                onClick={() => setIsReactivateConfirmOpen(true)}
              >
                Aktifkan Kembali
              </Button>
            )}
            {lead.archived_at && <RemoveRecord kind="leads" id={lead.id} name={lead.title} />}
          </div>
        </div>

        {/* PIPELINE PROGRESS BAR */}
        <div className="mt-8 border-t border-border/80 pt-6">
          <span className="text-xs uppercase text-muted-foreground tracking-wider">
            Pipeline Progression
          </span>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-6">
            {CANONICAL_STEPS.map((step, idx) => {
              const isCurrent = lead.status === step;
              const isPassed = currentStepIndex !== -1 && idx < currentStepIndex;

              return (
                <div
                  key={step}
                  className={`rounded-md border p-2.5 text-center transition-colors ${
                    isCurrent
                      ? 'border-accent-text/40 bg-accent/10 text-accent-text font-bold'
                      : isPassed
                        ? 'border-success/30 bg-success/5 text-success'
                        : 'border-border/60 bg-surface/30 text-muted-foreground'
                  }`}
                >
                  <div className="text-xs opacity-70">0{idx + 1}</div>
                  <div className="text-xs mt-0.5">{step}</div>
                </div>
              );
            })}
          </div>

          {/* Quick status transition action bar */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/50 pt-4">
            <span className="text-xs text-muted-foreground">Ubah Tahapan:</span>

            {/* Allowed transitions depending on current state */}
            {lead.status === 'NEW' && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-info/40 text-info hover:bg-info/10"
                  onClick={() => setTargetTransitionStatus('CONTACTED')}
                >
                  → Lanjut ke CONTACTED
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-border text-muted-foreground hover:text-muted-foreground"
                  onClick={() => setTargetTransitionStatus('NOT_QUALIFIED')}
                >
                  Tandai NOT QUALIFIED
                </Button>
              </>
            )}
            {lead.status === 'CONTACTED' && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-indigo-500/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/10"
                  onClick={() => setTargetTransitionStatus('DISCUSSION')}
                >
                  → Lanjut ke DISCUSSION
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-border text-muted-foreground hover:text-muted-foreground"
                  onClick={() => setTargetTransitionStatus('NOT_QUALIFIED')}
                >
                  Tandai NOT QUALIFIED
                </Button>
              </>
            )}
            {lead.status === 'DISCUSSION' && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-warning/40 text-warning hover:bg-warning/10"
                  onClick={() => setTargetTransitionStatus('QUALIFIED')}
                >
                  → Lanjut ke QUALIFIED
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-border text-muted-foreground hover:text-muted-foreground"
                  onClick={() => setTargetTransitionStatus('NOT_QUALIFIED')}
                >
                  Tandai NOT QUALIFIED
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-danger/40 text-danger hover:bg-danger/10"
                  onClick={() => setTargetTransitionStatus('LOST')}
                >
                  Tandai LOST
                </Button>
              </>
            )}
            {lead.status === 'QUALIFIED' && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-purple-500/40 text-purple-700 dark:text-purple-300 hover:bg-purple-500/10"
                  onClick={() => setTargetTransitionStatus('QUOTATION')}
                >
                  → Lanjut ke QUOTATION
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-danger/40 text-danger hover:bg-danger/10"
                  onClick={() => setTargetTransitionStatus('LOST')}
                >
                  Tandai LOST
                </Button>
              </>
            )}
            {lead.status === 'QUOTATION' && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-success/40 text-success hover:bg-success/10"
                  onClick={() => setTargetTransitionStatus('CONVERTED')}
                >
                  ★ Lanjut ke CONVERTED
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-danger/40 text-danger hover:bg-danger/10"
                  onClick={() => setTargetTransitionStatus('LOST')}
                >
                  Tandai LOST
                </Button>
              </>
            )}

            {lead.status === 'LOST' && (
              <span className="text-xs text-danger">
                Alasan batal: &quot;{lead.lost_reason}&quot;
              </span>
            )}
            {lead.status === 'CONVERTED' && (
              <span className="text-xs text-success">
                ✓ Prospek berhasil dikonversi.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* DETAIL GRIDS */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Left Column: Lead Info */}
        <div className="space-y-6 md:col-span-2">
          <div className="rounded-lg border border-border bg-surface p-5 space-y-4">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              Kualifikasi & Rincian Prospek
            </h3>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-muted-foreground">Estimasi Nilai Prospek:</span>
                <p className="text-base font-bold text-accent-text mt-0.5">
                  {formatIDR(lead.estimated_value)}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Target Tanggal Follow-up:</span>
                <p className="text-foreground mt-0.5">
                  {lead.follow_up_date || '-'}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Sumber (Lead Source):</span>
                <p className="text-foreground mt-0.5">{lead.source}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Perusahaan / Brand:</span>
                <p className="text-foreground mt-0.5">{lead.company_name || '-'}</p>
              </div>
              <div className="col-span-2">
                <span className="text-muted-foreground">Catatan / Kebutuhan Bisnis:</span>
                <p className="text-foreground mt-1 whitespace-pre-wrap bg-background/50 p-3 rounded border border-border/50">
                  {lead.notes || 'Belum ada catatan rincian.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Linked Client & System Metadata */}
        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-surface p-5 space-y-4">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              Tautan Client
            </h3>
            {linkedClient ? (
              <div className="space-y-2 text-xs">
                <div className="font-semibold text-foreground text-sm">
                  {linkedClient.name}
                </div>
                <div className="text-xs text-muted-foreground">
                  Tipe: {linkedClient.type} • Status: {linkedClient.status}
                </div>
                <div className="pt-2">
                  <Link
                    href={`/crm/clients/${linkedClient.id}`}
                    className="inline-flex items-center text-xs text-accent-text hover:underline"
                  >
                    Buka Profil Client 360 →
                  </Link>
                </div>
              </div>
            ) : (
              <div className="text-xs text-muted-foreground space-y-2">
                <p>Lead ini belum ditautkan ke entitas client manapun.</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsEditOpen(true)}
                  className="w-full text-xs"
                >
                  Tautkan Client
                </Button>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-border bg-surface p-5 space-y-3 text-xs text-muted-foreground">
            <h3 className="text-xs font-semibold text-foreground border-b border-border pb-2 font-sans">
              Metadata Sistem
            </h3>
            <div>
              <span>Lead ID:</span>
              <p className="text-foreground truncate">{lead.id}</p>
            </div>
            <div>
              <span>Dibuat:</span>
              <p className="text-foreground">
                {new Date(lead.created_at).toLocaleString('id-ID')}
              </p>
            </div>
            <div>
              <span>Terakhir Diperbarui:</span>
              <p className="text-foreground">
                {new Date(lead.updated_at).toLocaleString('id-ID')}
              </p>
            </div>
            {lead.archived_at && (
              <div className="text-danger">
                <span>Diarsipkan pada:</span>
                <p>{new Date(lead.archived_at).toLocaleString('id-ID')}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* EDIT LEAD MODAL */}
      {isEditOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs overflow-y-auto"
        >
          <div className="my-8 w-full max-w-lg rounded-lg border border-border bg-surface p-6 shadow-2xl">
            <h2 className="text-base font-semibold text-foreground border-b border-border pb-3">
              Edit Informasi Lead
            </h2>

            <form onSubmit={handleUpdateLead} className="mt-4 space-y-4">
              <Field>
                <FieldLabel htmlFor="edit-lead-title">Judul Prospek *</FieldLabel>
                <Input
                  id="edit-lead-title"
                  value={leadForm.title}
                  onChange={(e) => setLeadForm({ ...leadForm, title: e.target.value })}
                  required
                  disabled={isSubmitting}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit-lead-client">Tautkan ke Client</FieldLabel>
                <select
                  id="edit-lead-client"
                  value={leadForm.client_id}
                  onChange={(e) => setLeadForm({ ...leadForm, client_id: e.target.value })}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  disabled={isSubmitting}
                >
                  <option value="">-- Tanpa Tautan Client --</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.type})
                    </option>
                  ))}
                </select>
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="edit-lead-contact">Nama Kontak *</FieldLabel>
                  <Input
                    id="edit-lead-contact"
                    value={leadForm.contact_name}
                    onChange={(e) => setLeadForm({ ...leadForm, contact_name: e.target.value })}
                    required
                    disabled={isSubmitting}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="edit-lead-company">Perusahaan</FieldLabel>
                  <Input
                    id="edit-lead-company"
                    value={leadForm.company_name}
                    onChange={(e) => setLeadForm({ ...leadForm, company_name: e.target.value })}
                    disabled={isSubmitting}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="edit-lead-email">Email</FieldLabel>
                  <Input
                    id="edit-lead-email"
                    type="email"
                    value={leadForm.contact_email}
                    onChange={(e) => setLeadForm({ ...leadForm, contact_email: e.target.value })}
                    disabled={isSubmitting}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="edit-lead-phone">Telepon</FieldLabel>
                  <Input
                    id="edit-lead-phone"
                    value={leadForm.contact_phone}
                    onChange={(e) => setLeadForm({ ...leadForm, contact_phone: e.target.value })}
                    disabled={isSubmitting}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="edit-lead-source">Sumber</FieldLabel>
                  <select
                    id="edit-lead-source"
                    value={leadForm.source}
                    onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value as LeadSource })}
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    disabled={isSubmitting}
                  >
                    <option value="WEBSITE">WEBSITE</option>
                    <option value="RFQ">RFQ</option>
                    <option value="WHATSAPP">WHATSAPP</option>
                    <option value="REFERRAL">REFERRAL</option>
                    <option value="INSTAGRAM">INSTAGRAM</option>
                    <option value="PHONE">PHONE</option>
                    <option value="MEETING">MEETING</option>
                    <option value="MANUAL">MANUAL</option>
                  </select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="edit-lead-val">Estimasi Nilai (IDR)</FieldLabel>
                  <Input
                    id="edit-lead-val"
                    type="number"
                    min="0"
                    step="100000"
                    value={leadForm.estimated_value}
                    onChange={(e) => setLeadForm({ ...leadForm, estimated_value: e.target.value })}
                    disabled={isSubmitting}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="edit-lead-fu">Target Tanggal Follow-up</FieldLabel>
                <Input
                  id="edit-lead-fu"
                  type="date"
                  value={leadForm.follow_up_date}
                  onChange={(e) => setLeadForm({ ...leadForm, follow_up_date: e.target.value })}
                  disabled={isSubmitting}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit-lead-notes">Catatan</FieldLabel>
                <Textarea
                  id="edit-lead-notes"
                  value={leadForm.notes}
                  onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
                  rows={3}
                  disabled={isSubmitting}
                />
              </Field>

              <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsEditOpen(false)}>
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={isSubmitting}>
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM TRANSITION MODAL */}
      {targetTransitionStatus && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-2xl">
            <h3 className="text-base font-semibold text-foreground">
              Transisi Status ke {targetTransitionStatus}
            </h3>
            <p className="mt-2 text-xs text-muted-foreground">
              Apakah Anda yakin ingin memindahkan lead ini ke tahapan{' '}
              <span className="font-bold text-foreground">{targetTransitionStatus}</span>?
            </p>

            {targetTransitionStatus === 'LOST' && (
              <div className="mt-4 space-y-2">
                <label htmlFor="detail-lost-reason" className="text-xs font-medium text-foreground">
                  Alasan Penolakan (Lost Reason) <span className="text-danger">*</span>
                </label>
                <textarea
                  id="detail-lost-reason"
                  value={lostReasonInput}
                  onChange={(e) => setLostReasonInput(e.target.value)}
                  placeholder="Klien memilih opsi lain atau menunda proyek..."
                  rows={3}
                  className="w-full rounded-md border border-border bg-surface p-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  required
                />
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setTargetTransitionStatus(null);
                  setLostReasonInput('');
                }}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleTransitionSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Memproses...' : 'Konfirmasi'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM ARCHIVE MODAL */}
      <ConfirmModal
        isOpen={isArchiveConfirmOpen}
        title="Arsipkan Lead?"
        description="Apakah Anda yakin ingin mengarsipkan lead ini? Status historis dan log akan tetap tersimpan."
        confirmLabel="Ya, Arsipkan"
        variant="warning"
        isLoading={isSubmitting}
        onConfirm={handleArchive}
        onCancel={() => setIsArchiveConfirmOpen(false)}
      />

      {/* CONFIRM REACTIVATE MODAL */}
      <ConfirmModal
        isOpen={isReactivateConfirmOpen}
        title="Aktifkan Kembali Lead?"
        description="Apakah Anda yakin ingin mengembalikan lead ini dari arsip?"
        confirmLabel="Ya, Aktifkan"
        variant="primary"
        isLoading={isSubmitting}
        onConfirm={handleReactivate}
        onCancel={() => setIsReactivateConfirmOpen(false)}
      />
    </div>
  );
}
