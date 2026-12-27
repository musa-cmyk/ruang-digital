'use client';

import { useTransition } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { EWalletRead } from '@ruang-digital/types';
import { setEWalletShownAction } from '@/lib/settings/actions';

/** An open eye: clients see it on their invoice. A crossed-out eye: it is kept, but not listed. */
export function ShowOnInvoice({ wallet, name, disabled, onResult }: { wallet: EWalletRead; name: string; disabled?: boolean; onResult: (error: boolean, text: string) => void }) {
  const [busy, start] = useTransition();
  const shown = wallet.is_active;
  const Icon = shown ? Eye : EyeOff;
  const toggle = () => start(async () => {
    try {
      const result = await setEWalletShownAction(wallet.provider, !shown);
      onResult(!result.success, result.success ? `${name} ${shown ? 'disembunyikan dari invoice.' : 'tampil di invoice.'}` : result.error.message);
    } catch { onResult(true, 'Koneksi terputus. Coba lagi.'); }
  });
  return (
    <button type="button" role="switch" aria-checked={shown} aria-label={`Tampilkan ${name} di invoice`} title={shown ? 'Sembunyikan dari invoice' : 'Tampilkan di invoice'} disabled={busy || disabled} onClick={toggle}
      className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${shown ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-transparent text-muted-foreground hover:text-foreground'}`}>
      <Icon className="size-5" aria-hidden="true" />
    </button>
  );
}
