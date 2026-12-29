'use client';

import { useState } from 'react';
import { QrisCode, qrPath } from '@ruang-digital/ui/components/qris-code';

/** On a phone nobody can scan their own screen, so the code can be saved and opened from the payment app's gallery button. */
function picture(payload: string, name: string): Promise<Blob | null> {
  const { size, path } = qrPath(payload);
  const square = 14, side = size * square, canvas = document.createElement('canvas');
  canvas.width = side; canvas.height = side + 130;
  const draw = canvas.getContext('2d')!;
  draw.fillStyle = '#fff'; draw.fillRect(0, 0, canvas.width, canvas.height);
  draw.fillStyle = '#000'; draw.textAlign = 'center';
  draw.font = '700 44px sans-serif'; draw.fillText('QRIS', side / 2, 62);
  draw.font = '500 34px sans-serif'; draw.fillText(name, side / 2, side + 100, side - 60);
  draw.translate(0, 50); draw.scale(square, square); draw.fill(new Path2D(path));
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/** Keeps the code as a picture on the visitor's device. */
export function SaveQris({ payload, name }: { payload: string; name: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  async function save() {
    const blob = await picture(payload, name).catch(() => null);
    if (blob) {
      const link = document.createElement('a'), address = URL.createObjectURL(blob);
      link.href = address; link.download = 'QRIS-Ruang-Digital.png'; link.click();
      setTimeout(() => URL.revokeObjectURL(address), 10000);
    }
    setState(blob ? 'done' : 'failed');
    setTimeout(() => setState('idle'), 3000);
  }
  return <button type="button" className="copy-number" onClick={save}><span aria-live="polite">{state === 'done' ? 'Tersimpan' : state === 'failed' ? 'Belum bisa disimpan' : 'Simpan gambar'}</span></button>;
}

export function QrisPay({ payload, name, amount, heading }: { payload: string; name: string; amount: string; heading: string }) {
  return (
    <div className="invoice-bank">
      <h2>{heading}</h2>
      <div className="qris-pay">
        <QrisCode payload={payload} label="Kode QRIS" />
        <div>
          <p translate="no">a.n. {name}</p>
          <p>Pindai dengan aplikasi bank atau e-wallet apa saja, lalu isi {amount}.</p>
          <SaveQris payload={payload} name={name} />
        </div>
      </div>
      <p>Membuka ini di HP? Simpan gambarnya, lalu pilih dari galeri di menu bayar atau pindai aplikasimu.</p>
    </div>
  );
}
