/**
 * @file apps/owner/src/components/crm/Client360Client.tsx
 * @description Client 360 interactive console: Overview, Contacts, Communications & Lifecycle Actions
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
  ClientRead,
  ClientContactRead,
  ClientCommunicationRead,
  ClientType,
  CommunicationType,
  CreateClientContactInput,
  UpdateClientContactInput,
  CreateClientCommunicationInput,
  UpdateClientCommunicationInput,
} from '@ruang-digital/types';
import {
  updateClientAction,
  archiveClientAction,
  reactivateClientAction,
  createClientContactAction,
  updateClientContactAction,
  deleteClientContactAction,
  createClientCommunicationAction,
  updateClientCommunicationAction,
} from '@/lib/crm/actions';
import { ClientStatusBadge } from './StatusBadge';
import { ConfirmModal } from './ConfirmModal';
import { RemoveRecord } from './RemoveRecord';
import { EmptyState } from './EmptyState';

function toLocalDateTimeInputValue(value: Date | string = new Date()): string {
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) {
    const fallback = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${fallback.getFullYear()}-${pad(fallback.getMonth() + 1)}-${pad(fallback.getDate())}T${pad(fallback.getHours())}:${pad(fallback.getMinutes())}`;
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-` +
    `${pad(date.getMonth() + 1)}-` +
    `${pad(date.getDate())}T` +
    `${pad(date.getHours())}:` +
    `${pad(date.getMinutes())}`
  );
}

const CLIENT_TYPE: Record<string, string> = { COMPANY: 'Perusahaan', INDIVIDUAL: 'Perorangan', PERSON: 'Perorangan', ORGANIZATION: 'Organisasi', SCHOOL: 'Sekolah' };

export interface Client360ClientProps {
  /** Quotations, invoices and projects, rendered on the server. */
  work: React.ReactNode;
  client: ClientRead;
  contacts: ClientContactRead[];
  communications: ClientCommunicationRead[];
}

export function Client360Client({
  client,
  contacts,
  communications,
  work,
}: Client360ClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<'overview' | 'contacts' | 'communications' | 'work'>('work');

  // Modal states
  const [isEditClientOpen, setIsEditClientOpen] = React.useState(false);
  const [isArchiveConfirmOpen, setIsArchiveConfirmOpen] = React.useState(false);
  const [isReactivateConfirmOpen, setIsReactivateConfirmOpen] = React.useState(false);
  const [isAddContactOpen, setIsAddContactOpen] = React.useState(false);
  const [editingContact, setEditingContact] = React.useState<ClientContactRead | null>(null);
  const [deletingContactId, setDeletingContactId] = React.useState<string | null>(null);
  const [isAddCommOpen, setIsAddCommOpen] = React.useState(false);
  const [editingComm, setEditingComm] = React.useState<ClientCommunicationRead | null>(null);

  // Form loading states
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = React.useState<string | null>(null);

  // Ubah klien Form State
  const [clientForm, setClientForm] = React.useState<{
    name: string;
    type: ClientType;
    email: string;
    phone: string;
    address: string;
    tax_id: string;
    notes: string;
  }>({
    name: client.name,
    type: client.type,
    email: client.email || '',
    phone: client.phone || '',
    address: client.address || '',
    tax_id: client.tax_id || '',
    notes: client.notes || '',
  });

  // Handle Ubah klien Submit
  const handleUpdateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setIsSubmitting(true);
    try {
      const res = await updateClientAction(client.id, {
        name: clientForm.name.trim(),
        type: clientForm.type,
        email: clientForm.email.trim() || null,
        phone: clientForm.phone.trim() || null,
        address: clientForm.address.trim() || null,
        tax_id: clientForm.tax_id.trim() || null,
        notes: clientForm.notes.trim() || null,
      });

      if (!res.success) {
        setActionError(res.error.message);
        return;
      }

      setIsEditClientOpen(false);
      setActionSuccess('Informasi client berhasil diperbarui.');
      router.refresh();
    } catch {
      setActionError('Gagal memperbarui client.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Archive Client
  const handleArchiveClient = async () => {
    setActionError(null);
    setIsSubmitting(true);
    try {
      const res = await archiveClientAction(client.id);
      if (!res.success) {
        setActionError(res.error.message);
        return;
      }
      setIsArchiveConfirmOpen(false);
      setActionSuccess('Client telah diarsipkan. Data riwayat tetap tersimpan.');
      router.refresh();
    } catch {
      setActionError('Gagal mengarsipkan client.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reactivate Client
  const handleReactivateClient = async () => {
    setActionError(null);
    setIsSubmitting(true);
    try {
      const res = await reactivateClientAction(client.id);
      if (!res.success) {
        setActionError(res.error.message);
        return;
      }
      setIsReactivateConfirmOpen(false);
      setActionSuccess('Client berhasil diaktifkan kembali.');
      router.refresh();
    } catch {
      setActionError('Gagal mengaktifkan kembali client.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Contact Form State
  const [contactForm, setContactForm] = React.useState<{
    name: string;
    position: string;
    email: string;
    phone: string;
    is_primary: boolean;
    notes: string;
  }>({
    name: '',
    position: '',
    email: '',
    phone: '',
    is_primary: false,
    notes: '',
  });

  const openAddContact = () => {
    setContactForm({
      name: '',
      position: '',
      email: '',
      phone: '',
      is_primary: contacts.length === 0,
      notes: '',
    });
    setEditingContact(null);
    setIsAddContactOpen(true);
  };

  const openEditContact = (c: ClientContactRead) => {
    setContactForm({
      name: c.name,
      position: c.position || '',
      email: c.email || '',
      phone: c.phone || '',
      is_primary: c.is_primary,
      notes: c.notes || '',
    });
    setEditingContact(c);
    setIsAddContactOpen(true);
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    if (!contactForm.name.trim()) return;

    setIsSubmitting(true);
    try {
      if (editingContact) {
        const payload: UpdateClientContactInput = {
          name: contactForm.name.trim(),
          position: contactForm.position.trim() || null,
          email: contactForm.email.trim() || null,
          phone: contactForm.phone.trim() || null,
          is_primary: contactForm.is_primary,
          notes: contactForm.notes.trim() || null,
        };
        const res = await updateClientContactAction(editingContact.id, payload, client.id);
        if (!res.success) {
          setActionError(res.error.message);
          return;
        }
      } else {
        const payload: CreateClientContactInput = {
          name: contactForm.name.trim(),
          position: contactForm.position.trim() || null,
          email: contactForm.email.trim() || null,
          phone: contactForm.phone.trim() || null,
          is_primary: contactForm.is_primary,
          notes: contactForm.notes.trim() || null,
        };
        const res = await createClientContactAction(client.id, payload);
        if (!res.success) {
          setActionError(res.error.message);
          return;
        }
      }

      setIsAddContactOpen(false);
      setActionSuccess('Data kontak berhasil disimpan.');
      router.refresh();
    } catch {
      setActionError('Gagal menyimpan kontak.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteContact = async () => {
    if (!deletingContactId) return;
    setActionError(null);
    setIsSubmitting(true);
    try {
      const res = await deleteClientContactAction(deletingContactId, client.id);
      if (!res.success) {
        setActionError(res.error.message);
        return;
      }
      setDeletingContactId(null);
      setActionSuccess('Kontak berhasil dihapus.');
      router.refresh();
    } catch {
      setActionError('Gagal menghapus kontak.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Communication Form State
  const [commForm, setCommForm] = React.useState<{
    channel: string;
    type: CommunicationType;
    summary: string;
    communication_at: string;
    follow_up_date: string;
    lead_id: string;
  }>({
    channel: 'WHATSAPP',
    type: 'OUTBOUND',
    summary: '',
    communication_at: toLocalDateTimeInputValue(),
    follow_up_date: '',
    lead_id: '',
  });

  const openAddComm = () => {
    setCommForm({
      channel: 'WHATSAPP',
      type: 'OUTBOUND',
      summary: '',
      communication_at: toLocalDateTimeInputValue(),
      follow_up_date: '',
      lead_id: '',
    });
    setEditingComm(null);
    setIsAddCommOpen(true);
  };

  const openEditComm = (comm: ClientCommunicationRead) => {
    setCommForm({
      channel: comm.channel,
      type: comm.type,
      summary: comm.summary,
      communication_at: toLocalDateTimeInputValue(comm.communication_at),
      follow_up_date: comm.follow_up_date || '',
      lead_id: comm.lead_id || '',
    });
    setEditingComm(comm);
    setIsAddCommOpen(true);
  };

  const handleSaveCommunication = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    if (!commForm.summary.trim() || !commForm.channel.trim()) return;

    setIsSubmitting(true);
    try {
      if (editingComm) {
        const payload: UpdateClientCommunicationInput = {
          channel: commForm.channel.trim(),
          type: commForm.type,
          summary: commForm.summary.trim(),
          communication_at: commForm.communication_at ? new Date(commForm.communication_at).toISOString() : undefined,
          follow_up_date: commForm.follow_up_date ? commForm.follow_up_date : null,
          lead_id: editingComm.lead_id || null,
        };
        const res = await updateClientCommunicationAction(editingComm.id, payload, client.id);
        if (!res.success) {
          setActionError(res.error.message);
          return;
        }
        setActionSuccess('Log komunikasi berhasil diperbarui.');
      } else {
        const payload: CreateClientCommunicationInput = {
          channel: commForm.channel.trim(),
          type: commForm.type,
          summary: commForm.summary.trim(),
          communication_at: commForm.communication_at ? new Date(commForm.communication_at).toISOString() : undefined,
          follow_up_date: commForm.follow_up_date ? commForm.follow_up_date : null,
          lead_id: commForm.lead_id.trim() || null,
        };

        const res = await createClientCommunicationAction(client.id, payload);
        if (!res.success) {
          setActionError(res.error.message);
          return;
        }
        setActionSuccess('Log komunikasi berhasil dicatat.');
      }

      setIsAddCommOpen(false);
      setEditingComm(null);
      setCommForm({
        channel: 'WHATSAPP',
        type: 'OUTBOUND',
        summary: '',
        communication_at: toLocalDateTimeInputValue(),
        follow_up_date: '',
        lead_id: '',
      });
      router.refresh();
    } catch {
      setActionError('Gagal menyimpan komunikasi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb navigation */}
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground flex items-center gap-1.5">
        <Link href="/crm/clients" className="hover:text-foreground">
          Clients
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold">{client.name}</span>
      </nav>

      {/* Alerts */}
      {actionError && (
        <div className="rounded-md border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div className="rounded-md border border-success/30 bg-success/10 p-3 text-xs text-success flex items-center justify-between">
          <span>{actionSuccess}</span>
          <button type="button" onClick={() => setActionSuccess(null)} className="text-xs opacity-70 hover:opacity-100">✕</button>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="rounded-lg border border-border bg-surface p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">{client.name}</h1>
              <ClientStatusBadge status={client.status} />
              <Badge variant="outline" className="text-xs text-muted-foreground">
                {CLIENT_TYPE[client.type] ?? client.type}
              </Badge>
            </div>

            {/* Quick Contact Actions */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              {client.email && (
                <a
                  href={`mailto:${client.email}`}
                  className="flex items-center gap-1.5 text-foreground hover:text-accent-text transition-colors"
                >
                  <Mail className="size-4" aria-hidden="true" /> {client.email}
                </a>
              )}
              {client.phone && (
                <a
                  href={`https://wa.me/${client.phone.replace(/\D/g, '').replace(/^0/, '62')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-foreground hover:text-success transition-colors"
                >
                  <MessageCircle className="size-4" aria-hidden="true" /> {client.phone}
                </a>
              )}
              {client.tax_id && (
                <span className="font-mono">NPWP: {client.tax_id}</span>
              )}
            </div>

            {client.status === 'ARCHIVED' && (
              <p className="text-xs text-muted-foreground italic">
                * Client ini berstatus diarsipkan. Semua riwayat kontak dan log komunikasi tetap tersimpan.
              </p>
            )}
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditClientOpen(true)}
            >
              Ubah klien
            </Button>

            {client.status === 'ACTIVE' ? (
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
            {client.status === 'ARCHIVED' && <RemoveRecord kind="clients" id={client.id} name={client.name} />}
          </div>
        </div>
      </div>

      {/* SEGMENTED TABS */}
      <div className="border-b border-border">
        <nav aria-label="Tabs" className="flex gap-5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('work')}
            className={`pb-3 whitespace-nowrap text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'work'
                ? 'border-primary text-accent-text font-bold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Pekerjaan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`pb-3 whitespace-nowrap text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'overview'
                ? 'border-primary text-accent-text font-bold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Profil
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('contacts')}
            className={`pb-3 whitespace-nowrap text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'contacts'
                ? 'border-primary text-accent-text font-bold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Kontak ({contacts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('communications')}
            className={`pb-3 whitespace-nowrap text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'communications'
                ? 'border-primary text-accent-text font-bold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Komunikasi ({communications.length})
          </button>
        </nav>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface p-5 space-y-4">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              Informasi Umum
            </h3>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-muted-foreground">Nama Resmi:</span>
                <p className="font-semibold text-foreground mt-0.5">{client.name}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Tipe Entitas:</span>
                <p className="text-foreground mt-0.5">{CLIENT_TYPE[client.type] ?? client.type}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Email:</span>
                <p className="text-foreground mt-0.5">{client.email || '-'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Telepon:</span>
                <p className="text-foreground mt-0.5">{client.phone || '-'}</p>
              </div>
              <div className="col-span-2">
                <span className="text-muted-foreground">Alamat:</span>
                <p className="text-foreground mt-0.5">{client.address || '-'}</p>
              </div>
              <div className="col-span-2">
                <span className="text-muted-foreground">NPWP / Tax ID:</span>
                <p className="text-foreground mt-0.5">{client.tax_id || '-'}</p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-surface p-5 space-y-4">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              Catatan & Audit Operasional
            </h3>
            <div className="text-xs space-y-3">
              <div>
                <span className="text-muted-foreground">Catatan Internal:</span>
                <p className="text-foreground mt-1 whitespace-pre-wrap bg-background/50 p-2.5 rounded border border-border/50">
                  {client.notes || 'Tidak ada catatan internal.'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4 border-t border-border/50 pt-3 text-xs text-muted-foreground">
                <div>
                  <span>Dibuat:</span>
                  <p className="text-foreground mt-0.5">
                    {new Date(client.created_at).toLocaleString('id-ID')}
                  </p>
                </div>
                <div>
                  <span>Terakhir Diperbarui:</span>
                  <p className="text-foreground mt-0.5">
                    {new Date(client.updated_at).toLocaleString('id-ID')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONTACTS */}
      {activeTab === 'contacts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Daftar Kontak Person (PIC)</h3>
            <Button size="sm" onClick={openAddContact}>
              + Tambah Kontak
            </Button>
          </div>

          {contacts.length === 0 ? (
            <EmptyState
              title="Belum ada kontak."
              description="Tambahkan PIC atau kontak personel yang dapat dihubungi untuk klien ini."
              actionLabel="+ Tambah Kontak"
              onAction={openAddContact}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  className={`rounded-lg border bg-surface p-4 space-y-3 ${
                    contact.is_primary ? 'border-primary/50 shadow-xs' : 'border-border'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-semibold text-foreground text-sm">{contact.name}</h4>
                        {contact.is_primary && (
                          <Badge
                            variant="outline"
                            className="border-primary/50 bg-primary/10 text-accent-text text-xs px-1.5 py-0"
                          >
                            Utama
                          </Badge>
                        )}
                      </div>
                      {contact.position && (
                        <p className="text-xs text-muted-foreground">{contact.position}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditContact(contact)}
                        className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingContactId(contact.id)}
                        className="text-xs text-danger hover:text-danger px-1.5 py-0.5 rounded"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>

                  <div className="text-xs space-y-1 text-muted-foreground border-t border-border/50 pt-2">
                    {contact.email && <div><Mail className="mr-1.5 inline size-4" aria-hidden="true" />{contact.email}</div>}
                    {contact.phone && <div><MessageCircle className="mr-1.5 inline size-4" aria-hidden="true" />{contact.phone}</div>}
                    {contact.notes && (
                      <p className="text-xs font-sans text-muted-foreground italic mt-1">
                        &quot;{contact.notes}&quot;
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: COMMUNICATIONS */}
      {activeTab === 'communications' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Log Komunikasi & Interaksi</h3>
            <Button size="sm" onClick={() => setIsAddCommOpen(true)}>
              + Catat Komunikasi
            </Button>
          </div>

          {communications.length === 0 ? (
            <EmptyState
              title="Belum ada riwayat komunikasi."
              description="Catat interaksi meeting, pesan WhatsApp, email, atau panggilan telepon untuk klien ini."
              actionLabel="+ Catat Komunikasi"
              onAction={() => setIsAddCommOpen(true)}
            />
          ) : (
            <div className="relative border-l-2 border-border/80 pl-4 ml-2 space-y-6">
              {communications.map((comm) => {
                const commDate = new Date(comm.communication_at).toLocaleString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div key={comm.id} className="relative space-y-1.5">
                    {/* Timeline bullet */}
                    <span
                      className={`absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-surface ${
                        comm.type === 'INBOUND' ? 'bg-info' : 'bg-primary'
                      }`}
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          comm.type === 'INBOUND'
                            ? 'border-info/40 text-info bg-info/10'
                            : 'border-primary/40 text-accent-text bg-primary/10'
                        }`}
                      >
                        {comm.type === 'INBOUND' ? 'Masuk' : 'Keluar'}
                      </Badge>

                      <span className="text-xs font-semibold text-foreground">
                        {comm.channel}
                      </span>

                      <span className="text-xs text-muted-foreground">
                        {commDate}
                      </span>

                      {comm.follow_up_date && (
                        <Badge variant="outline" className="border-warning/40 text-warning bg-warning/10 text-xs">
                          Follow-up: {comm.follow_up_date}
                        </Badge>
                      )}

                      {comm.lead_id && (
                        <span className="text-xs text-indigo-700 dark:text-indigo-300">
                          (Linked Lead: {comm.lead_id.slice(0, 8)}...)
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditComm(comm)}
                        className="ml-auto text-xs text-muted-foreground hover:text-foreground px-2 py-0.5 rounded border border-border/40 hover:border-border text-xs"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="rounded-lg border border-border bg-surface p-3 text-xs text-foreground whitespace-pre-wrap">
                      {comm.summary}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'work' && work}

      {/* EDIT CLIENT DIALOG */}
      {isEditClientOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs overflow-y-auto"
        >
          <div className="my-8 w-full max-w-lg rounded-lg border border-border bg-surface p-6 shadow-2xl">
            <h2 className="text-base font-semibold text-foreground border-b border-border pb-3">
              Edit Informasi Client
            </h2>

            <form onSubmit={handleUpdateClient} className="mt-4 space-y-4">
              <Field>
                <FieldLabel htmlFor="edit-name">Nama Client</FieldLabel>
                <Input
                  id="edit-name"
                  value={clientForm.name}
                  onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                  required
                  disabled={isSubmitting}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit-type">Tipe Client</FieldLabel>
                <select
                  id="edit-type"
                  value={clientForm.type}
                  onChange={(e) => setClientForm({ ...clientForm, type: e.target.value as ClientType })}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  disabled={isSubmitting}
                >
                  <option value="COMPANY">COMPANY</option>
                  <option value="INDIVIDUAL">INDIVIDUAL</option>
                  <option value="ORGANIZATION">ORGANIZATION</option>
                </select>
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="edit-email">Email</FieldLabel>
                  <Input
                    id="edit-email"
                    type="email"
                    value={clientForm.email}
                    onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                    disabled={isSubmitting}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="edit-phone">Telepon</FieldLabel>
                  <Input
                    id="edit-phone"
                    value={clientForm.phone}
                    onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                    disabled={isSubmitting}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="edit-address">Alamat</FieldLabel>
                <Input
                  id="edit-address"
                  value={clientForm.address}
                  onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })}
                  disabled={isSubmitting}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit-tax">NPWP / Tax ID</FieldLabel>
                <Input
                  id="edit-tax"
                  value={clientForm.tax_id}
                  onChange={(e) => setClientForm({ ...clientForm, tax_id: e.target.value })}
                  disabled={isSubmitting}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit-notes">Catatan</FieldLabel>
                <Textarea
                  id="edit-notes"
                  value={clientForm.notes}
                  onChange={(e) => setClientForm({ ...clientForm, notes: e.target.value })}
                  rows={3}
                  disabled={isSubmitting}
                />
              </Field>

              <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsEditClientOpen(false)}>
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

      {/* ADD / EDIT CONTACT DIALOG */}
      {isAddContactOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs overflow-y-auto"
        >
          <div className="my-8 w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-2xl">
            <h2 className="text-base font-semibold text-foreground border-b border-border pb-3">
              {editingContact ? 'Edit Kontak' : 'Tambah Kontak Baru'}
            </h2>

            <form onSubmit={handleSaveContact} className="mt-4 space-y-4">
              <Field>
                <FieldLabel htmlFor="contact-name">Nama Kontak *</FieldLabel>
                <Input
                  id="contact-name"
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  placeholder="Nama lengkap PIC"
                  required
                  disabled={isSubmitting}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="contact-pos">Jabatan / Posisi</FieldLabel>
                <Input
                  id="contact-pos"
                  value={contactForm.position}
                  onChange={(e) => setContactForm({ ...contactForm, position: e.target.value })}
                  placeholder="cth: IT Manager, Direktur, dsb."
                  disabled={isSubmitting}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="contact-email">Email</FieldLabel>
                  <Input
                    id="contact-email"
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    disabled={isSubmitting}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="contact-phone">Telepon</FieldLabel>
                  <Input
                    id="contact-phone"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    disabled={isSubmitting}
                  />
                </Field>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="contact-primary"
                  checked={contactForm.is_primary}
                  onChange={(e) => setContactForm({ ...contactForm, is_primary: e.target.checked })}
                  className="rounded border-border bg-surface text-accent-text"
                  disabled={isSubmitting}
                />
                <label htmlFor="contact-primary" className="text-xs text-foreground cursor-pointer">
                  Jadikan Kontak Utama (Primary Contact)
                </label>
              </div>

              <Field>
                <FieldLabel htmlFor="contact-notes">Catatan</FieldLabel>
                <Textarea
                  id="contact-notes"
                  value={contactForm.notes}
                  onChange={(e) => setContactForm({ ...contactForm, notes: e.target.value })}
                  rows={2}
                  disabled={isSubmitting}
                />
              </Field>

              <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsAddContactOpen(false)}>
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={isSubmitting}>
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Kontak'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD COMMUNICATION DIALOG */}
      {isAddCommOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs overflow-y-auto"
        >
          <div className="my-8 w-full max-w-lg rounded-lg border border-border bg-surface p-6 shadow-2xl">
            <h2 className="text-base font-semibold text-foreground border-b border-border pb-3">
              {editingComm ? 'Edit Log Komunikasi' : 'Catat Log Komunikasi'}
            </h2>

            <form onSubmit={handleSaveCommunication} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="comm-channel">Channel *</FieldLabel>
                  <select
                    id="comm-channel"
                    value={commForm.channel}
                    onChange={(e) => setCommForm({ ...commForm, channel: e.target.value })}
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    disabled={isSubmitting}
                  >
                    <option value="WHATSAPP">WHATSAPP</option>
                    <option value="EMAIL">EMAIL</option>
                    <option value="PHONE">PHONE</option>
                    <option value="MEETING">MEETING</option>
                    <option value="ZOOM">ZOOM / VIDEO CALL</option>
                  </select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="comm-type">Tipe *</FieldLabel>
                  <select
                    id="comm-type"
                    value={commForm.type}
                    onChange={(e) => setCommForm({ ...commForm, type: e.target.value as CommunicationType })}
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    disabled={isSubmitting}
                  >
                    <option value="OUTBOUND">OUTBOUND (Kita menghubungi)</option>
                    <option value="INBOUND">INBOUND (Klien menghubungi)</option>
                  </select>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="comm-at">Waktu Komunikasi</FieldLabel>
                  <Input
                    id="comm-at"
                    type="datetime-local"
                    value={commForm.communication_at}
                    onChange={(e) => setCommForm({ ...commForm, communication_at: e.target.value })}
                    disabled={isSubmitting}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="comm-followup">Tanggal Follow-up</FieldLabel>
                  <Input
                    id="comm-followup"
                    type="date"
                    value={commForm.follow_up_date}
                    onChange={(e) => setCommForm({ ...commForm, follow_up_date: e.target.value })}
                    disabled={isSubmitting}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="comm-summary">Ringkasan Komunikasi *</FieldLabel>
                <Textarea
                  id="comm-summary"
                  value={commForm.summary}
                  onChange={(e) => setCommForm({ ...commForm, summary: e.target.value })}
                  placeholder="Poin-poin pembahasan, tanggapan klien, atau hasil pertemuan..."
                  rows={4}
                  required
                  disabled={isSubmitting}
                />
              </Field>

              <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsAddCommOpen(false);
                    setEditingComm(null);
                  }}
                >
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={isSubmitting}>
                  {isSubmitting
                    ? 'Menyimpan...'
                    : editingComm
                      ? 'Simpan Perubahan'
                      : 'Simpan Log'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modals */}
      <ConfirmModal
        isOpen={isArchiveConfirmOpen}
        title="Arsipkan Client?"
        description={`Apakah Anda yakin ingin mengarsipkan ${client.name}? Data kontak dan riwayat komunikasi akan tetap tersimpan secara historis.`}
        confirmLabel="Ya, Arsipkan"
        variant="warning"
        isLoading={isSubmitting}
        onConfirm={handleArchiveClient}
        onCancel={() => setIsArchiveConfirmOpen(false)}
      />

      <ConfirmModal
        isOpen={isReactivateConfirmOpen}
        title="Aktifkan Kembali Client?"
        description={`Apakah Anda yakin ingin mengaktifkan kembali ${client.name} ke status ACTIVE?`}
        confirmLabel="Ya, Aktifkan"
        variant="primary"
        isLoading={isSubmitting}
        onConfirm={handleReactivateClient}
        onCancel={() => setIsReactivateConfirmOpen(false)}
      />

      <ConfirmModal
        isOpen={Boolean(deletingContactId)}
        title="Hapus Kontak?"
        description="Apakah Anda yakin ingin menghapus data kontak person ini dari klien?"
        confirmLabel="Hapus Kontak"
        variant="danger"
        isLoading={isSubmitting}
        onConfirm={handleDeleteContact}
        onCancel={() => setDeletingContactId(null)}
      />
    </div>
  );
}
