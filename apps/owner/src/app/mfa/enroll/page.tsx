'use client';

import { MfaEnrollmentSettings } from '@/components/settings/MfaEnrollmentSettings';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@ruang-digital/ui/components/button';

/** Middleware admits only an authenticated ACTIVE OWNER; no business data is loaded. */
export default function RestrictedMfaEnrollmentPage() {
  async function signOut() {
    await createClient().auth.signOut();
    window.location.href = '/login';
  }

  return (
    <main className="min-h-screen bg-background px-4 py-12">
      <div className="mx-auto max-w-xl space-y-6">
        <div className="space-y-2">
          <h1 className="text-xl font-semibold">Aktifkan Autentikasi Dua Faktor</h1>
          <p className="text-sm text-muted-foreground">
            Selesaikan penyiapan authenticator dan verifikasi kode 6 digit untuk mengakses Ruang Digital.
            Akses bisnis dibatasi sampai sesi AAL2 terkonfirmasi.
          </p>
        </div>
        <MfaEnrollmentSettings restricted />
        <Button type="button" variant="outline" onClick={signOut}>Keluar</Button>
      </div>
    </main>
  );
}
