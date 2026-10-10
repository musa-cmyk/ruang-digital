'use client';

/**
 * @file apps/owner/src/components/settings/BusinessProfileForm.tsx
 * @description Editable Business Profile form for Ruang Digital Owner application
 */

import * as React from 'react';
import { useRouter } from 'next/navigation';
import type { BusinessProfileRead, SaveBusinessProfileInput } from '@ruang-digital/types';
import { saveBusinessProfileAction } from '@/lib/settings/actions';
import { Input } from '@ruang-digital/ui/components/input';

import { Label } from '@ruang-digital/ui/components/label';
import { Textarea } from '@ruang-digital/ui/components/textarea';
import { Button } from '@ruang-digital/ui/components/button';

export interface BusinessProfileFormProps {
  profile: BusinessProfileRead | null;
}

interface FormState {
  business_name: string;
  legal_name: string;
  email: string;
  phone: string;
  whatsapp_number: string;
  address: string;
  website_url: string;
  tax_id: string;
}

export function BusinessProfileForm({ profile }: BusinessProfileFormProps) {
  const router = useRouter();

  const [formData, setFormData] = React.useState<FormState>({
    business_name: profile?.business_name ?? '',
    legal_name: profile?.legal_name ?? '',
    email: profile?.email ?? '',
    phone: profile?.phone ?? '',
    whatsapp_number: profile?.whatsapp_number ?? '',
    address: profile?.address ?? '',
    website_url: profile?.website_url ?? '',
    tax_id: profile?.tax_id ?? '',
  });

  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  // Sync state if profile prop updates after revalidation
  React.useEffect(() => {
    if (profile) {
      setFormData({
        business_name: profile.business_name ?? '',
        legal_name: profile.legal_name ?? '',
        email: profile.email ?? '',
        phone: profile.phone ?? '',
        whatsapp_number: profile.whatsapp_number ?? '',
        address: profile.address ?? '',
        website_url: profile.website_url ?? '',
        tax_id: profile.tax_id ?? '',
      });
    }
  }, [profile]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear feedback on user typing
    if (errorMessage) setErrorMessage(null);
    if (successMessage) setSuccessMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const payload: SaveBusinessProfileInput = {
      business_name: formData.business_name,
      legal_name: formData.legal_name || null,
      email: formData.email,
      phone: formData.phone,
      whatsapp_number: formData.whatsapp_number || null,
      address: formData.address,
      website_url: formData.website_url || null,
      tax_id: formData.tax_id || null,
    };

    try {
      const result = await saveBusinessProfileAction(payload);

      if (!result.success) {
        const { code, message } = result.error;
        if (code === 'MFA_REQUIRED') {
          setErrorMessage('Verifikasi MFA diperlukan sebelum menyimpan perubahan.');
        } else if (code === 'VALIDATION_ERROR') {
          setErrorMessage(message || 'Harap periksa kembali input data usaha Anda.');
        } else if (code === 'UNAUTHORIZED') {
          setErrorMessage('Anda tidak memiliki wewenang untuk menyimpan perubahan ini.');
        } else if (code === 'BUSINESS_PROFILE_CONFLICT') {
          setErrorMessage('Profil bisnis untuk workspace ini sudah terdaftar.');
        } else {
          setErrorMessage('Gagal menyimpan identitas usaha. Silakan coba kembali beberapa saat lagi.');
        }
        setIsSubmitting(false);
        return;
      }

      setSuccessMessage('Identitas usaha berhasil disimpan.');
      setIsSubmitting(false);
      // Revalidate Server Components to reflect latest snapshot data
      router.refresh();
    } catch {
      setErrorMessage('Terjadi kesalahan jaringan atau sistem. Silakan coba kembali.');
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" data-testid="business-profile-form">
      {successMessage && (
        <div
          role="status"
          data-testid="business-profile-success"
          className="rounded-md border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-600 dark:text-emerald-400"
        >
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          data-testid="business-profile-error"
          className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs font-medium text-destructive"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* 1. Nama Bisnis */}
        <div className="space-y-1.5">
          <Label htmlFor="bp-business-name">
            Nama Bisnis <span className="text-destructive">*</span>
          </Label>
          <Input
            id="bp-business-name"
            name="business_name"
            value={formData.business_name}
            onChange={handleChange}
            placeholder="PT Ruang Digital Solusindo"
            required
            disabled={isSubmitting}
            autoComplete="organization"
          />
        </div>

        {/* 2. Nama Legal / Badan Hukum */}
        <div className="space-y-1.5">
          <Label htmlFor="bp-legal-name">Nama Legal / Badan Usaha</Label>
          <Input
            id="bp-legal-name"
            name="legal_name"
            value={formData.legal_name}
            onChange={handleChange}
            placeholder="PT Ruang Digital Solusindo"
            disabled={isSubmitting}
          />
        </div>

        {/* 3. Email Bisnis */}
        <div className="space-y-1.5">
          <Label htmlFor="bp-email">
            Email Bisnis <span className="text-destructive">*</span>
          </Label>
          <Input
            id="bp-email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="contact@ruangdigital.dev"
            required
            disabled={isSubmitting}
            autoComplete="email"
          />
        </div>

        {/* 4. Telepon Bisnis */}
        <div className="space-y-1.5">
          <Label htmlFor="bp-phone">
            Telepon Bisnis <span className="text-destructive">*</span>
          </Label>
          <Input
            id="bp-phone"
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={handleChange}
            placeholder="+62 812 3456 7890"
            required
            disabled={isSubmitting}
            autoComplete="tel"
          />
        </div>

        {/* 5. WhatsApp Bisnis */}
        <div className="space-y-1.5">
          <Label htmlFor="bp-whatsapp">WhatsApp Bisnis</Label>
          <Input
            id="bp-whatsapp"
            name="whatsapp_number"
            type="tel"
            value={formData.whatsapp_number}
            onChange={handleChange}
            placeholder="+62 812 3456 7890"
            disabled={isSubmitting}
          />
        </div>

        {/* 6. Website */}
        <div className="space-y-1.5">
          <Label htmlFor="bp-website">Website Resmi</Label>
          <Input
            id="bp-website"
            name="website_url"
            type="url"
            value={formData.website_url}
            onChange={handleChange}
            placeholder="https://ruangdigital.dev"
            disabled={isSubmitting}
          />
        </div>

        {/* 7. NPWP / Tax ID */}
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="bp-tax-id">NPWP / Tax ID</Label>
          <Input
            id="bp-tax-id"
            name="tax_id"
            value={formData.tax_id}
            onChange={handleChange}
            placeholder="01.234.567.8-901.000"
            disabled={isSubmitting}
          />
        </div>

        {/* 8. Alamat Operasional */}
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="bp-address">
            Alamat Operasional <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id="bp-address"
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="Jl. Jenderal Sudirman No. 12, Jakarta Selatan"
            rows={3}
            required
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="flex items-center justify-end pt-2">
        <Button
          type="submit"
          disabled={isSubmitting}
          data-testid="save-business-profile-button"
          className="min-w-44"
        >
          {isSubmitting ? 'Menyimpan...' : 'Simpan Identitas Usaha'}
        </Button>
      </div>
    </form>
  );
}
