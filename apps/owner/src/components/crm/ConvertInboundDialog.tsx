/**
 * @file apps/owner/src/components/crm/ConvertInboundDialog.tsx
 * @description Dialog modal for Atomic Inbound Request to Lead conversion via PostgreSQL RPC
 */

'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@ruang-digital/ui/components/button';
import { Input } from '@ruang-digital/ui/components/input';
import { Textarea } from '@ruang-digital/ui/components/textarea';
import { Field, FieldLabel } from '@ruang-digital/ui/components/field';
import type { InboundRequestRead, ClientRead, ConvertInboundToLeadInput } from '@ruang-digital/types';
import { convertInboundToLeadAction } from '@/lib/crm/actions';
import { ConflictAlert } from './ConflictAlert';

export interface ConvertInboundDialogProps {
  isOpen: boolean;
  inbound: InboundRequestRead;
  clients: ClientRead[];
  onClose: () => void;
  onSuccess?: () => void;
}

export function ConvertInboundDialog({
  isOpen,
  inbound,
  clients,
  onClose,
  onSuccess,
}: ConvertInboundDialogProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [conflictError, setConflictError] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const [formData, setFormData] = React.useState<{
    title: string;
    client_id: string;
    estimated_value: string;
    follow_up_date: string;
    notes: string;
  }>({
    title: inbound.company_name
      ? `Prospek: ${inbound.company_name} - Intake Formulir`
      : `Prospek: ${inbound.sender_name} - Intake Formulir`,
    client_id: '',
    estimated_value: '',
    follow_up_date: '',
    notes: inbound.message || '',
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setConflictError(null);
    setFieldErrors({});

    if (!formData.title.trim()) {
      setFieldErrors({ title: 'Judul lead wajib diisi.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: ConvertInboundToLeadInput = {
        inboundRequestId: inbound.id,
        title: formData.title.trim(),
        clientId: formData.client_id || null,
        estimatedValue: formData.estimated_value
          ? Number(formData.estimated_value)
          : null,
        followUpDate: formData.follow_up_date || null,
        notes: formData.notes.trim() || null,
      };

      const result = await convertInboundToLeadAction(payload);
      if (!result.success) {
        if (result.error.code === 'CONFLICT') {
          setConflictError(result.error.message);
        } else if (result.error.field) {
          setFieldErrors({ [result.error.field]: result.error.message });
        } else {
          setErrorMessage(result.error.message);
        }
        return;
      }

      onClose();
      if (onSuccess) onSuccess();
      router.push(`/crm/leads/${result.data.lead.id}`);
    } catch {
      setErrorMessage('Terjadi kesalahan jaringan saat melakukan konversi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="convert-inbound-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div className="my-8 w-full max-w-lg rounded-lg border border-border bg-[#0D1117] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <h2 id="convert-inbound-title" className="text-base font-semibold text-foreground">
              Konversi Inbound Request ke Lead
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Proses ini berjalan secara atomik melalui PostgreSQL RPC. Inbound akan berstatus CONVERTED.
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

        {conflictError && (
          <div className="mt-4">
            <ConflictAlert message={conflictError} onReload={() => router.refresh()} />
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {errorMessage}
          </div>
        )}

        {/* Source Inbound Information Preview */}
        <div className="mt-4 rounded-md border border-border/70 bg-surface/40 p-3 text-xs space-y-1">
          <div className="font-semibold text-slate-300">Data Pemohon (Inbox):</div>
          <div className="text-foreground">
            {inbound.sender_name} {inbound.company_name ? `(${inbound.company_name})` : ''}
          </div>
          <div className="text-muted-foreground font-mono text-[11px]">
            {inbound.sender_email || ''} {inbound.sender_phone ? `• ${inbound.sender_phone}` : ''}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <Field>
            <FieldLabel htmlFor="convert-title">
              Judul Lead Prospek <span className="text-rose-400">*</span>
            </FieldLabel>
            <Input
              id="convert-title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="cth: Pengadaan Sistem Web - Perusahaan ABC"
              required
              disabled={isSubmitting}
            />
            {fieldErrors.title && (
              <p className="text-xs text-rose-400 mt-1">{fieldErrors.title}</p>
            )}
          </Field>

          <Field>
            <FieldLabel htmlFor="convert-client">Tautkan ke Client Terdaftar (Opsional)</FieldLabel>
            <select
              id="convert-client"
              name="client_id"
              value={formData.client_id}
              onChange={handleChange}
              disabled={isSubmitting}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="">-- Tanpa Tautan Client (Akan Diproses Lepas) --</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="convert-val">Estimasi Nilai (IDR)</FieldLabel>
              <Input
                id="convert-val"
                name="estimated_value"
                type="number"
                min="0"
                step="100000"
                value={formData.estimated_value}
                onChange={handleChange}
                placeholder="cth: 35000000"
                disabled={isSubmitting}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="convert-fu">Target Tanggal Follow-up</FieldLabel>
              <Input
                id="convert-fu"
                name="follow_up_date"
                type="date"
                value={formData.follow_up_date}
                onChange={handleChange}
                disabled={isSubmitting}
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="convert-notes">Catatan Lead Awal</FieldLabel>
            <Textarea
              id="convert-notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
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
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="bg-[#B7F34A] text-black hover:bg-[#a6e03d] font-semibold"
            >
              {isSubmitting ? 'Mengonversi...' : 'Konversi Jadi Lead'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
