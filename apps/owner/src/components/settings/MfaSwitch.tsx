'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@ruang-digital/ui/components/button';
import { createClient } from '@/lib/supabase/client';
import { getMfaUserFriendlyErrorMessage, getVerifiedTotpFactor, type MfaFactor } from '@/lib/supabase/mfa';

/** The owner's own choice. Off needs a code entered just now; the database checks that too. */
export function MfaSwitch({ required }: { required: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(required);
  const [asking, setAsking] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [withCode, setWithCode] = useState(true);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  useEffect(() => { void createClient().auth.mfa.getAuthenticatorAssuranceLevel().then(({ data }) => setWithCode(data?.currentLevel === 'aal2')); }, []);

  async function save(next: boolean) {
    const { error } = await createClient().rpc('set_owner_mfa_required', { p_required: next });
    if (error) {
      setMessage({ error: true, text: /verified authenticator/i.test(error.message) ? 'Pasang aplikasi authenticator dulu di bawah ini.' : 'Belum tersimpan. Coba lagi sebentar.' });
      return;
    }
    setOn(next); setAsking(false); setCode('');
    setMessage({ error: false, text: next ? 'MFA menyala. Masuk berikutnya akan diminta kode.' : 'MFA mati. Masuk berikutnya cukup dengan kata sandi.' });
    router.refresh();
  }

  async function turnOn() {
    setBusy(true); setMessage(null);
    try { await save(true); } catch { setMessage({ error: true, text: 'Koneksi terputus. Coba lagi.' }); } finally { setBusy(false); }
  }

  async function turnOff(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setMessage(null);
    try {
      const { auth } = createClient();
      const { data } = await auth.mfa.listFactors();
      const factor = getVerifiedTotpFactor((data?.all ?? []) as MfaFactor[]);
      if (!factor) { setMessage({ error: true, text: 'Aplikasi authenticator tidak ditemukan. Muat ulang halaman.' }); return; }
      const { error } = await auth.mfa.challengeAndVerify({ factorId: factor.id, code });
      if (error) { setCode(''); setMessage({ error: true, text: getMfaUserFriendlyErrorMessage(error) }); return; }
      await save(false);
    } catch { setMessage({ error: true, text: 'Koneksi terputus. Coba lagi.' }); } finally { setBusy(false); }
  }

  return (
    <div className="mb-6 space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 id="mfa-switch" className="text-sm font-medium text-foreground">Minta kode saat masuk</h3>
          <p className="mt-1 text-sm text-muted-foreground">{on ? 'Menyala. Kata sandi saja tidak cukup untuk masuk.' : 'Mati. Siapa pun yang tahu kata sandimu bisa membuka data klien dan keuangan.'}</p>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-labelledby="mfa-switch" disabled={busy} onClick={() => { setMessage(null); if (on) setAsking(!asking); else void turnOn(); }}
          className={`inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${on ? 'justify-end border-primary bg-primary' : 'justify-start border-muted-foreground bg-muted'}`}>
          <span className={`size-5 rounded-full ${on ? 'bg-primary-foreground' : 'bg-muted-foreground'}`} />
        </button>
      </div>
      {asking && (
        <form onSubmit={turnOff} className="space-y-3 border-t border-border pt-4">
          <p className="text-sm text-foreground">Setelah dimatikan, satu-satunya penjaga adalah kata sandimu. Pastikan kata sandinya kuat dan tidak dipakai di tempat lain. Mengubah rekening bank dan identitas usaha tetap minta kode.</p>
          <label className="block max-w-xs text-sm text-muted-foreground">Kode 6 digit dari aplikasi authenticator
            <input autoFocus inputMode="numeric" autoComplete="one-time-code" required pattern="\d{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))} className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-center text-lg tracking-widest text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50" />
          </label>
          <div className="flex flex-wrap gap-2"><Button type="submit" size="sm" disabled={busy || code.length !== 6} className="bg-danger text-white hover:bg-danger/90 dark:text-black">{busy ? 'Memproses...' : 'Matikan MFA'}</Button><Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => { setAsking(false); setCode(''); }}>Batal</Button></div>
        </form>
      )}
      {!on && !withCode && <p className="text-sm text-muted-foreground">Mau mengubah rekening bank atau identitas usaha? <Link href="/mfa" prefetch={false} className="font-semibold text-accent-text underline">Masukkan kode dulu</Link></p>}
      {message && <p role={message.error ? 'alert' : 'status'} className={`text-sm ${message.error ? 'text-danger' : 'text-success'}`}>{message.text}</p>}
    </div>
  );
}
