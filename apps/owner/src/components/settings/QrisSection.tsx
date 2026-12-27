'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { readQris } from '@ruang-digital/business';
import type { EWalletRead } from '@ruang-digital/types';
import { Badge } from '@ruang-digital/ui/components/badge';
import { Button } from '@ruang-digital/ui/components/button';
import { QrisCode } from '@ruang-digital/ui/components/qris-code';
import { saveEWalletAction } from '@/lib/settings/actions';
import { createClient } from '@/lib/supabase/client';

/** Posters are large and dense, so a few sizes are tried. The picture itself never leaves the browser; only the text in the code is kept. */
async function readPicture(file: File): Promise<string | null> {
  const [{ default: jsQR }, image] = await Promise.all([import('jsqr'), createImageBitmap(file)]);
  const canvas = document.createElement('canvas'), draw = canvas.getContext('2d', { willReadFrequently: true })!;
  try {
    for (const longest of [1600, 1100, 2400, 750]) {
      const scale = Math.min(1, longest / Math.max(image.width, image.height));
      canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
      draw.fillStyle = '#fff'; draw.fillRect(0, 0, canvas.width, canvas.height);
      draw.drawImage(image, 0, 0, canvas.width, canvas.height);
      const found = jsQR(draw.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
      if (found?.data) return found.data;
    }
    return null;
  } finally { image.close(); }
}

export function QrisSection({ qris }: { qris: EWalletRead | null }) {
  const picker = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<{ payload: string; name: string; city: string } | null>(null);
  const [reading, setReading] = useState(false);
  const [saving, start] = useTransition();
  const busy = reading || saving;
  const [withCode, setWithCode] = useState(true);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  useEffect(() => { void createClient().auth.mfa.getAuthenticatorAssuranceLevel().then(({ data }) => setWithCode(data?.currentLevel === 'aal2')); }, []);

  async function pick(file: File | undefined) {
    if (!file) return;
    setReading(true); setMessage(null); setPicked(null);
    try {
      const payload = await readPicture(file);
      const merchant = payload && readQris(payload);
      if (merchant) setPicked({ payload: payload.trim(), ...merchant });
      else setMessage({ error: true, text: payload ? 'Ini bukan QRIS toko yang bisa dipakai berulang. Pakai gambar QRIS dari aplikasi merchant-mu.' : 'Kode QR-nya belum terbaca. Pakai gambar asli dari aplikasinya, bukan foto layar yang miring atau buram.' });
    } catch { setMessage({ error: true, text: 'Gambarnya tidak bisa dibuka. Coba gambar JPG atau PNG.' }); } finally { setReading(false); if (picker.current) picker.current.value = ''; }
  }

  function save(payload: string, name: string, active: boolean) {
    setMessage(null);
    start(async () => {
      try {
        const result = await saveEWalletAction({ provider: 'QRIS', number: payload, holder_name: name, is_active: active });
        if (!result.success) { setMessage({ error: true, text: result.error.message }); return; }
        setPicked(null);
        setMessage({ error: false, text: active ? 'QRIS tampil di invoice.' : 'QRIS disembunyikan dari invoice.' });
      } catch { setMessage({ error: true, text: 'Koneksi terputus. Coba lagi.' }); }
    });
  }

  const shown = picked ?? (qris && { payload: qris.number, name: qris.holder_name, city: '' });
  return (
    <div className="space-y-4">
      {!withCode && <p className="text-sm text-foreground">Mengubah tujuan pembayaran perlu kode. <Link href="/mfa" prefetch={false} className="font-semibold text-accent-text underline">Masukkan kode dulu</Link></p>}
      <input ref={picker} type="file" accept="image/*" hidden aria-label="Gambar QRIS" onChange={(event) => void pick(event.target.files?.[0])} />
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center">
        {shown && <QrisCode payload={shown.payload} label="Kode QRIS" className="w-40 shrink-0 rounded-md border border-border" />}
        <div className="min-w-0 space-y-3">
          {shown ? (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground"><span translate="no">{shown.name}</span>{picked ? <Badge variant="outline" className="text-xs">Belum disimpan</Badge> : <Badge variant={qris?.is_active ? 'secondary' : 'outline'} className="text-xs">{qris?.is_active ? 'Tampil di invoice' : 'Disembunyikan'}</Badge>}</div>
              <p className="text-sm text-muted-foreground">{picked ? 'Pastikan ini nama usahamu. Nama ini yang dilihat klien saat memindai.' : 'Nama ini yang dilihat klien saat memindai.'}</p>
            </div>
          ) : <p className="text-sm text-muted-foreground">Belum ada QRIS. Pilih gambarnya, nanti kodenya dibaca dan dibuat ulang supaya tajam di layar dan di PDF.</p>}
          <div className="flex flex-wrap gap-2">
            {picked && <Button type="button" size="sm" disabled={busy} onClick={() => save(picked.payload, picked.name, true)}>{busy ? 'Menyimpan...' : 'Simpan dan tampilkan'}</Button>}
            {picked && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => { setPicked(null); setMessage(null); }}>Batal</Button>}
            {!picked && <Button type="button" size="sm" variant={qris ? 'outline' : 'default'} disabled={busy} onClick={() => picker.current?.click()}>{busy ? 'Memproses...' : qris ? 'Ganti gambar' : 'Pilih gambar QRIS'}</Button>}
            {!picked && qris && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => save(qris.number, qris.holder_name, !qris.is_active)}>{qris.is_active ? 'Sembunyikan' : 'Tampilkan'}</Button>}
          </div>
        </div>
      </div>
      {message && <p role={message.error ? 'alert' : 'status'} className={`text-sm ${message.error ? 'text-danger' : 'text-success'}`}>{message.text}</p>}
    </div>
  );
}
