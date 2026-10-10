'use client';

/**
 * @file apps/owner/src/components/settings/OperationalDefaultsSection.tsx
 * @description Operational Defaults edit form section for Ruang Digital Owner application
 */

import * as React from 'react';
import { useRouter } from 'next/navigation';
import type {
  WorkspaceBusinessSettings,
  UpdateWorkspaceBusinessSettingsInput,
} from '@ruang-digital/types';
import { updateWorkspaceBusinessSettingsAction } from '@/lib/settings/actions';
import { Badge } from '@ruang-digital/ui/components/badge';
import { Button } from '@ruang-digital/ui/components/button';
import { Input } from '@ruang-digital/ui/components/input';
import { Label } from '@ruang-digital/ui/components/label';

export interface OperationalDefaultsSectionProps {
  workspace: WorkspaceBusinessSettings;
  revisionLimit: number;
}

interface FormState {
  name: string;
  currency: string;
  timezone: string;
  locale: string;
}

export function OperationalDefaultsSection({
  workspace,
  revisionLimit,
}: OperationalDefaultsSectionProps) {
  const router = useRouter();

  const [formData, setFormData] = React.useState<FormState>({
    name: workspace.name,
    currency: workspace.currency,
    timezone: workspace.timezone,
    locale: workspace.locale,
  });

  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    setFormData({
      name: workspace.name,
      currency: workspace.currency,
      timezone: workspace.timezone,
      locale: workspace.locale,
    });
  }, [workspace]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage(null);
    if (successMessage) setSuccessMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const payload: UpdateWorkspaceBusinessSettingsInput = {
      name: formData.name.trim(),
      currency: formData.currency.trim(),
      timezone: formData.timezone.trim(),
      locale: formData.locale.trim(),
    };

    try {
      const result = await updateWorkspaceBusinessSettingsAction(payload);

      if (!result.success) {
        const { code, message } = result.error;
        if (code === 'MFA_REQUIRED') {
          setErrorMessage('Verifikasi MFA diperlukan sebelum mengubah pengaturan operasional.');
        } else if (code === 'VALIDATION_ERROR') {
          setErrorMessage(message || 'Harap periksa kembali input pengaturan operasional.');
        } else if (code === 'UNAUTHORIZED') {
          setErrorMessage('Anda tidak memiliki wewenang untuk mengubah pengaturan operasional.');
        } else {
          setErrorMessage(
            'Gagal memperbarui pengaturan operasional. Silakan coba kembali beberapa saat lagi.'
          );
        }
        setIsSubmitting(false);
        return;
      }

      setSuccessMessage('Pengaturan operasional berhasil disimpan.');
      setIsSubmitting(false);
      router.refresh();
    } catch {
      setErrorMessage('Terjadi kesalahan jaringan atau sistem. Silakan coba kembali.');
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4"
      data-testid="operational-defaults-form"
    >
      {/* Feedback Messages */}
      {successMessage && (
        <div
          role="status"
          data-testid="operational-defaults-success"
          className="rounded-md border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-600 dark:text-emerald-400"
        >
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          data-testid="operational-defaults-error"
          className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs font-medium text-destructive"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* 1. Nama Workspace */}
        <div className="space-y-1.5">
          <Label htmlFor="workspace-name">
            Nama Workspace <span className="text-destructive">*</span>
          </Label>
          <Input
            id="workspace-name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            placeholder="Contoh: Ruang Digital"
            required
            disabled={isSubmitting}
            data-testid="input-workspace-name"
          />
        </div>

        {/* 2. Mata Uang Default */}
        <div className="space-y-1.5">
          <Label htmlFor="workspace-currency">
            Mata Uang Default <span className="text-destructive">*</span>
          </Label>
          <Input
            id="workspace-currency"
            name="currency"
            value={formData.currency}
            onChange={handleInputChange}
            placeholder="Contoh: IDR"
            required
            disabled={isSubmitting}
            data-testid="input-workspace-currency"
          />
          <p className="text-[11px] text-muted-foreground">
            Kode 3-huruf standar (contoh: IDR, USD)
          </p>
        </div>

        {/* 3. Zona Waktu */}
        <div className="space-y-1.5">
          <Label htmlFor="workspace-timezone">
            Zona Waktu <span className="text-destructive">*</span>
          </Label>
          <Input
            id="workspace-timezone"
            name="timezone"
            value={formData.timezone}
            onChange={handleInputChange}
            placeholder="Contoh: Asia/Jakarta"
            required
            disabled={isSubmitting}
            data-testid="input-workspace-timezone"
          />
        </div>

        {/* 4. Bahasa / Locale */}
        <div className="space-y-1.5">
          <Label htmlFor="workspace-locale">
            Bahasa / Locale <span className="text-destructive">*</span>
          </Label>
          <Input
            id="workspace-locale"
            name="locale"
            value={formData.locale}
            onChange={handleInputChange}
            placeholder="Contoh: id-ID"
            required
            disabled={isSubmitting}
            data-testid="input-workspace-locale"
          />
        </div>

        {/* 5. Batas Revisi Standar Proyek (READ-ONLY) */}
        <div
          data-testid="operational-defaults-revision-limit"
          className="space-y-1 sm:col-span-2 rounded-lg border border-border/80 bg-muted/20 p-3.5"
        >
          <span className="text-xs font-medium text-muted-foreground">
            Batas Revisi Standar Proyek
          </span>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Badge variant="secondary" className="font-mono text-xs">
              {revisionLimit} kali revisi
            </Badge>
            <span className="text-xs text-muted-foreground">
              Batas revisi canonical yang berlaku pada kontrak pengerjaan aplikasi klien (hanya-baca)
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end pt-2 border-t border-border">
        <Button
          type="submit"
          size="sm"
          disabled={isSubmitting}
          data-testid="submit-operational-defaults-button"
          className="min-w-36"
        >
          {isSubmitting ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </Button>
      </div>
    </form>
  );
}
