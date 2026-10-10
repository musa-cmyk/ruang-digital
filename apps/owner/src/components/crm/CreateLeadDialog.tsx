/**
 * @file apps/owner/src/components/crm/CreateLeadDialog.tsx
 * @description Dialog modal for creating a new Lead manually (always initial status NEW)
 */

'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@ruang-digital/ui/components/button';
import { Input } from '@ruang-digital/ui/components/input';
import { Textarea } from '@ruang-digital/ui/components/textarea';
import { Field, FieldLabel } from '@ruang-digital/ui/components/field';
import type { ClientRead, CreateLeadInput, LeadSource } from '@ruang-digital/types';
import { createLeadAction } from '@/lib/crm/actions';

export interface CreateLeadDialogProps {
  isOpen: boolean;
  clients: ClientRead[];
  onClose: () => void;
  onSuccess?: () => void;
}

export function CreateLeadDialog({
  isOpen,
  clients,
  onClose,
  onSuccess,
}: CreateLeadDialogProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const [formData, setFormData] = React.useState<{
    title: string;
    client_id: string;
    contact_name: string;
    contact_email: string;
    contact_phone: string;
    company_name: string;
    source: LeadSource;
    estimated_value: string;
    follow_up_date: string;
    notes: string;
  }>({
    title: '',
    client_id: '',
    contact_name: '',
    contact_email: '',
    contact_phone: '',
    company_name: '',
    source: 'WEBSITE',
    estimated_value: '',
    follow_up_date: '',
    notes: '',
  });

  if (!isOpen) return null;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleClientSelect = (clientId: string) => {
    const selected = clients.find((c) => c.id === clientId);
    if (selected) {
      setFormData((prev) => ({
        ...prev,
        client_id: clientId,
        company_name: prev.company_name || selected.name,
        contact_email: prev.contact_email || selected.email || '',
        contact_phone: prev.contact_phone || selected.phone || '',
      }));
    } else {
      setFormData((prev) => ({ ...prev, client_id: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (!formData.title.trim()) {
      setFieldErrors({ title: 'Judul lead wajib diisi.' });
      return;
    }
    if (!formData.contact_name.trim()) {
      setFieldErrors({ contact_name: 'Nama kontak wajib diisi.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateLeadInput = {
        title: formData.title.trim(),
        contact_name: formData.contact_name.trim(),
        source: formData.source,
        client_id: formData.client_id ? formData.client_id : null,
        contact_email: formData.contact_email.trim() || null,
        contact_phone: formData.contact_phone.trim() || null,
        company_name: formData.company_name.trim() || null,
        estimated_value: formData.estimated_value ? Number(formData.estimated_value) : null,
        follow_up_date: formData.follow_up_date ? formData.follow_up_date : null,
        notes: formData.notes.trim() || null,
      };

      const result = await createLeadAction(payload);
      if (!result.success) {
        if (result.error.field) {
          setFieldErrors({ [result.error.field]: result.error.message });
        } else {
          setErrorMessage(result.error.message);
        }
        return;
      }

      onClose();
      if (onSuccess) onSuccess();
      router.refresh();
    } catch {
      setErrorMessage('Terjadi kesalahan jaringan saat membuat lead.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-lead-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div className="my-8 w-full max-w-lg rounded-lg border border-border bg-[#0D1117] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <h2 id="create-lead-title" className="text-base font-semibold text-foreground">
              Tambah Lead Prospek
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Input prospek baru secara manual. Status otomatis diawali dari NEW.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground text-sm"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>

        {errorMessage && (
          <div className="mt-4 rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <Field>
            <FieldLabel htmlFor="create-lead-title-input">
              Judul Prospek <span className="text-rose-400">*</span>
            </FieldLabel>
            <Input
              id="create-lead-title-input"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="cth: Kemitraan Redesign Web Korporat"
              required
              disabled={isSubmitting}
            />
            {fieldErrors.title && (
              <p className="text-xs text-rose-400 mt-1">{fieldErrors.title}</p>
            )}
          </Field>

          <Field>
            <FieldLabel htmlFor="create-lead-client">Tautkan ke Client (Opsional)</FieldLabel>
            <select
              id="create-lead-client"
              name="client_id"
              value={formData.client_id}
              onChange={(e) => handleClientSelect(e.target.value)}
              disabled={isSubmitting}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="">-- Tanpa Tautan Client (Prospek Baru) --</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="create-lead-contact-name">
                Nama Kontak <span className="text-rose-400">*</span>
              </FieldLabel>
              <Input
                id="create-lead-contact-name"
                name="contact_name"
                value={formData.contact_name}
                onChange={handleChange}
                placeholder="Nama PIC"
                required
                disabled={isSubmitting}
              />
              {fieldErrors.contact_name && (
                <p className="text-xs text-rose-400 mt-1">{fieldErrors.contact_name}</p>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="create-lead-company">Nama Perusahaan / Brand</FieldLabel>
              <Input
                id="create-lead-company"
                name="company_name"
                value={formData.company_name}
                onChange={handleChange}
                placeholder="Perusahaan terkait"
                disabled={isSubmitting}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="create-lead-email">Email</FieldLabel>
              <Input
                id="create-lead-email"
                name="contact_email"
                type="email"
                value={formData.contact_email}
                onChange={handleChange}
                placeholder="pic@perusahaan.com"
                disabled={isSubmitting}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="create-lead-phone">Telepon / WhatsApp</FieldLabel>
              <Input
                id="create-lead-phone"
                name="contact_phone"
                value={formData.contact_phone}
                onChange={handleChange}
                placeholder="+62 812..."
                disabled={isSubmitting}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="create-lead-source">Sumber (Source)</FieldLabel>
              <select
                id="create-lead-source"
                name="source"
                value={formData.source}
                onChange={handleChange}
                disabled={isSubmitting}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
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
              <FieldLabel htmlFor="create-lead-value">Estimasi Nilai (IDR)</FieldLabel>
              <Input
                id="create-lead-value"
                name="estimated_value"
                type="number"
                min="0"
                step="100000"
                value={formData.estimated_value}
                onChange={handleChange}
                placeholder="cth: 25000000"
                disabled={isSubmitting}
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="create-lead-followup">Target Tanggal Follow-up</FieldLabel>
            <Input
              id="create-lead-followup"
              name="follow_up_date"
              type="date"
              value={formData.follow_up_date}
              onChange={handleChange}
              disabled={isSubmitting}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="create-lead-notes">Catatan Prospek</FieldLabel>
            <Textarea
              id="create-lead-notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              placeholder="Ekspektasi klien, timeline kebutuhan, preferensi teknologi..."
              rows={3}
              disabled={isSubmitting}
            />
          </Field>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? 'Membuat...' : 'Buat Lead'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
