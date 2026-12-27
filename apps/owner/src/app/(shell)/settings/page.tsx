import { PageLayout, PageHeader } from '@/components/page';
import { FormSection } from '@/components/form';
import {
  AppearanceSettings,
  BackupSection,
  TelegramSection,
  MfaEnrollmentSettings,
  MfaSwitch,
  BusinessProfileSection,
  BankAccountsSection,
  OperationalDefaultsSection,
} from '@/components/settings';
import { getBusinessSettingsSnapshot } from '@/lib/settings';
import { getOwnerLoginContext } from '@/lib/supabase/owner-context';
import { createClient } from '@/lib/supabase/server';
import { CANONICAL_REVISION_LIMIT } from '@ruang-digital/config';

export default async function SettingsPage() {
  const [snapshotResult, context] = await Promise.all([getBusinessSettingsSnapshot(), createClient().then(getOwnerLoginContext)]);
  const mfaRequired = context?.mfa_required !== false;

  return (
    <PageLayout>
      <PageHeader
        title="Pengaturan"
        description="Konfigurasi aplikasi dan identitas bisnis."
      />
      <div className="w-full max-w-4xl space-y-6">
        {!snapshotResult.success ? (
          <div
            role="alert"
            data-testid="business-settings-load-error"
            className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm font-medium text-destructive"
          >
            Pengaturan bisnis gagal dimuat. Silakan muat ulang halaman.
          </div>
        ) : (
          <>
            {/* 1. Identitas Usaha */}
            <FormSection
              title="Identitas Usaha"
              description="Informasi profil bisnis resmi, kontak operasional, dan perpajakan."
            >
              <BusinessProfileSection profile={snapshotResult.data.businessProfile} />
            </FormSection>

            {/* 2. Rekening Bank */}
            <FormSection
              title="Rekening Bank"
              description="Daftar rekening bank operasional untuk penerimaan pembayaran invoice."
            >
              <BankAccountsSection accounts={snapshotResult.data.bankAccounts} />
            </FormSection>

            {/* 3. Operational Defaults */}
            <FormSection
              title="Aturan kerja"
              description="Pengaturan default workspace, mata uang, zona waktu, dan batas revisi proyek."
            >
              <OperationalDefaultsSection
                workspace={snapshotResult.data.workspace}
                revisionLimit={CANONICAL_REVISION_LIMIT}
              />
            </FormSection>
          </>
        )}

        <FormSection title="Notifikasi Telegram" description="Kabar penting langsung ke HP-mu.">
          <TelegramSection />
        </FormSection>

        <FormSection title="Cadangan data" description="Simpan salinan semua datamu. Paket database gratis tidak membuatkan cadangan otomatis.">
          <BackupSection />
        </FormSection>

        {/* 4. Keamanan */}
        <FormSection
          title="Keamanan"
          description="Kode 6 digit dari aplikasi authenticator saat masuk (MFA)."
        >
          <MfaSwitch required={mfaRequired} />
          <MfaEnrollmentSettings />
        </FormSection>

        {/* 5. Appearance */}
        <FormSection
          title="Tampilan"
          description="Atur tampilan antarmuka Owner Ruang Digital."
        >
          <AppearanceSettings />
        </FormSection>
      </div>
    </PageLayout>
  );
}
