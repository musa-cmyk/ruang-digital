'use client';

import * as React from 'react';
import Link from 'next/link';
import { FormSection } from '@/components/form';
import { Field, FieldLabel, FieldDescription } from '@ruang-digital/ui/components/field';
import { Input } from '@ruang-digital/ui/components/input';
import { Textarea } from '@ruang-digital/ui/components/textarea';
import { Button } from '@ruang-digital/ui/components/button';

export function ClientForm() {
  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      className="w-full space-y-6"
    >
      <FormSection
        title="Informasi Client"
        description="Identitas utama client yang digunakan di seluruh sistem."
      >
        <div className="space-y-4">
          <Field>
            <FieldLabel htmlFor="client-name">
              Nama Client <span className="text-destructive">*</span>
            </FieldLabel>
            <Input
              id="client-name"
              name="name"
              type="text"
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="client-notes">Catatan</FieldLabel>
            <Textarea
              id="client-notes"
              name="notes"
              placeholder="Tambahkan catatan internal jika diperlukan."
            />
            <FieldDescription>
              Catatan internal operasional untuk konteks hubungan klien.
            </FieldDescription>
          </Field>
        </div>
      </FormSection>

      <FormSection
        title="Kontak Utama"
        description="Kontak person (PIC) utama untuk koordinasi dan komunikasi resmi."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field>
              <FieldLabel htmlFor="contact-name">
                Nama Kontak <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="contact-name"
                name="contactName"
                type="text"
                required
              />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="contact-email">Email</FieldLabel>
            <Input
              id="contact-email"
              name="contactEmail"
              type="email"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="contact-phone">Telepon</FieldLabel>
            <Input
              id="contact-phone"
              name="contactPhone"
              type="tel"
            />
          </Field>
        </div>
      </FormSection>

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="outline" asChild>
          <Link href="/crm/clients">Batal</Link>
        </Button>
        <Button type="button" disabled>
          Simpan Client
        </Button>
      </div>
    </form>
  );
}
