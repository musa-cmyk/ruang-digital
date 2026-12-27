'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { E_WALLET_NAME, E_WALLET_PROVIDERS, type EWalletProvider, type EWalletRead } from '@ruang-digital/types';
import { Badge } from '@ruang-digital/ui/components/badge';
import { Button } from '@ruang-digital/ui/components/button';
import { Input } from '@ruang-digital/ui/components/input';
import { Label } from '@ruang-digital/ui/components/label';
import { saveEWalletAction } from '@/lib/settings/actions';
import { createClient } from '@/lib/supabase/client';

export function EWalletsSection({ wallets }: { wallets: EWalletRead[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<EWalletProvider | null>(null);
  const [busy, setBusy] = useState(false);
  const [withCode, setWithCode] = useState(true);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  useEffect(() => { void createClient().auth.mfa.getAuthenticatorAssuranceLevel().then(({ data }) => setWithCode(data?.currentLevel === 'aal2')); }, []);

  async function save(event: FormEvent<HTMLFormElement>, provider: EWalletProvider) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true); setMessage(null);
    try {
      const result = await saveEWalletAction({ provider, number: String(data.get('number')), holder_name: String(data.get('holder_name')), is_active: data.get('is_active') === 'on' });
      if (!result.success) { setMessage({ error: true, text: result.error.message }); return; }
      setEditing(null);
      setMessage({ error: false, text: 'E-wallet tersimpan.' });
      router.refresh();
    } catch { setMessage({ error: true, text: 'Koneksi terputus. Coba lagi.' }); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Nomornya hanya terlihat oleh klien yang membuka tautan invoice, dan di PDF invoice. Tidak tampil di situs publik.</p>
      {!withCode && <p className="text-sm text-foreground">Mengubah tujuan pembayaran perlu kode. <Link href="/mfa" prefetch={false} className="font-semibold text-accent-text underline">Masukkan kode dulu</Link></p>}
      <ul className="space-y-3">
        {E_WALLET_PROVIDERS.map((provider) => {
          const wallet = wallets.find((item) => item.provider === provider);
          const name = E_WALLET_NAME[provider];
          return (
            <li key={provider} className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground"><span translate="no">{name}</span>{wallet && <Badge variant={wallet.is_active ? 'secondary' : 'outline'} className="text-xs">{wallet.is_active ? 'Tampil di invoice' : 'Disembunyikan'}</Badge>}</div>
                  <p className="break-words text-sm text-muted-foreground">{wallet ? <span translate="no">{wallet.number} a.n. {wallet.holder_name}</span> : 'Belum diisi'}</p>
                </div>
                {editing !== provider && <Button type="button" variant="outline" size="sm" disabled={busy} aria-label={`${wallet ? 'Ubah' : 'Isi nomor'} ${name}`} onClick={() => { setMessage(null); setEditing(provider); }}>{wallet ? 'Ubah' : 'Isi nomor'}</Button>}
              </div>
              {editing === provider && (
                <form onSubmit={(event) => save(event, provider)} className="mt-4 space-y-4 border-t border-border pt-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5"><Label htmlFor={`${provider}-number`}>Nomor HP di e-wallet</Label><Input id={`${provider}-number`} name="number" type="tel" inputMode="tel" autoComplete="off" autoFocus required maxLength={20} defaultValue={wallet?.number} placeholder="0812 3456 7890" disabled={busy} /></div>
                    <div className="space-y-1.5"><Label htmlFor={`${provider}-holder`}>Nama yang muncul saat klien mengirim</Label><Input id={`${provider}-holder`} name="holder_name" autoComplete="off" required minLength={2} maxLength={80} defaultValue={wallet?.holder_name} disabled={busy} /></div>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" name="is_active" defaultChecked={wallet?.is_active ?? true} disabled={busy} className="size-4 accent-primary" />Tampilkan di halaman invoice</label>
                  <div className="flex flex-wrap gap-2"><Button type="submit" size="sm" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan'}</Button><Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => { setEditing(null); setMessage(null); }}>Batal</Button></div>
                </form>
              )}
            </li>
          );
        })}
      </ul>
      {message && <p role={message.error ? 'alert' : 'status'} className={`text-sm ${message.error ? 'text-danger' : 'text-success'}`}>{message.text}</p>}
    </div>
  );
}
