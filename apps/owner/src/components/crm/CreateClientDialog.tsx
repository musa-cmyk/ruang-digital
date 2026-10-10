/**
 * @file apps/owner/src/components/crm/CreateClientDialog.tsx
 * @description Dialog modal for creating a new Client with canonical fields
 */

'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@ruang-digital/ui/components/button';
import { Input } from '@ruang-digital/ui/components/input';
import { Textarea } from '@ruang-digital/ui/components/textarea';
import { Field, FieldLabel } from '@ruang-digital/ui/components/field';
import type { ClientType, CreateClientInput } from '@ruang-digital/types';
import { createClientAction } from '@/lib/crm/actions';

export interface CreateClientDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function CreateClientDialog({
  isOpen,
  onClose,
  onSuccess,
}: CreateClientDialogProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const [formData, setFormData] = React.useState<{
    name: string;
    type: ClientType;
    email: string;
    phone: string;
    address: string;
    tax_id: string;
    notes: string;
  }>({
    name: '',
    type: 'COMPANY',
    email: '',
    phone: '',
    address: '',
    tax_id: '',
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (!formData.name.trim()) {
      setFieldErrors({ name: 'Nama client wajib diisi.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateClientInput = {
        name: formData.name.trim(),
        type: formData.type,
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        address: formData.address.trim() || null,
        tax_id: formData.tax_id.trim() || null,
        notes: formData.notes.trim() || null,
      };

      const result = await createClientAction(payload);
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
      setErrorMessage('Terjadi kesalahan jaringan saat menyimpan client.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-client-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div className="my-8 w-full max-w-lg rounded-lg border border-border bg-[#0D1117] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <h2 id="create-client-title" className="text-base font-semibold text-foreground">
              Tambah Client
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Daftarkan entitas klien baru ke dalam sistem Ruang Digital.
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
            <FieldLabel htmlFor="create-client-name">
              Nama Client <span className="text-rose-400">*</span>
            </FieldLabel>
            <Input
              id="create-client-name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="PT Contoh Teknologi atau Nama Individu"
              required
              disabled={isSubmitting}
            />
            {fieldErrors.name && (
              <p className="text-xs text-rose-400 mt-1">{fieldErrors.name}</p>
            )}
          </Field>

          <Field>
            <FieldLabel htmlFor="create-client-type">
              Tipe Client <span className="text-rose-400">*</span>
            </FieldLabel>
            <select
              id="create-client-type"
              name="type"
              value={formData.type}
              onChange={handleChange}
              disabled={isSubmitting}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="COMPANY">COMPANY (Perusahaan)</option>
              <option value="INDIVIDUAL">INDIVIDUAL (Individu)</option>
              <option value="ORGANIZATION">ORGANIZATION (Organisasi)</option>
            </select>
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="create-client-email">Email</FieldLabel>
              <Input
                id="create-client-email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="kontak@perusahaan.com"
                disabled={isSubmitting}
              />
              {fieldErrors.email && (
                <p className="text-xs text-rose-400 mt-1">{fieldErrors.email}</p>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="create-client-phone">Telepon / WhatsApp</FieldLabel>
              <Input
                id="create-client-phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+62 812..."
                disabled={isSubmitting}
              />
              {fieldErrors.phone && (
                <p className="text-xs text-rose-400 mt-1">{fieldErrors.phone}</p>
              )}
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="create-client-address">Alamat</FieldLabel>
            <Input
              id="create-client-address"
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="Alamat kantor atau domisili"
              disabled={isSubmitting}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="create-client-tax-id">NPWP / Tax ID</FieldLabel>
            <Input
              id="create-client-tax-id"
              name="tax_id"
              value={formData.tax_id}
              onChange={handleChange}
              placeholder="00.000.000.0-000.000"
              disabled={isSubmitting}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="create-client-notes">Catatan Internal</FieldLabel>
            <Textarea
              id="create-client-notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              placeholder="Kebutuhan khusus, preferensi komunikasi, dsb."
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
              {isSubmitting ? 'Menyimpan...' : 'Simpan Client'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
