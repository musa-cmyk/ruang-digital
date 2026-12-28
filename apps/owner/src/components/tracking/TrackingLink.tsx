'use client';

import { useState } from 'react';
import { Copy, ExternalLink, MessageCircle } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';

/** Send, copy or open the page where a client follows the order. */
export function TrackingLink({ siteUrl, token, phone, message, form = false }: { siteUrl: string; token: string; phone: string | null; message: string; /** The complete order form instead of the page that shows the progress. */ form?: boolean }) {
  const [said, setSaid] = useState<{ error: boolean; text: string } | null>(null);
  const link = `${siteUrl}/pesanan/${token}${form ? '/formulir' : ''}`;
  const number = phone?.replace(/\D/g, '').replace(/^0/, '62');
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {number && <Button asChild size="sm"><a href={`https://wa.me/${number}?text=${encodeURIComponent(`${message}\n${link}`)}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />Kirim ke WhatsApp klien</a></Button>}
        <Button size="sm" variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(link); setSaid({ error: false, text: form ? 'Tautan formulir disalin.' : 'Tautan pantau disalin.' }); } catch { setSaid({ error: true, text: 'Belum bisa menyalin. Buka halamannya, lalu salin alamatnya.' }); } }}><Copy aria-hidden="true" />Salin tautan</Button>
        <Button asChild size="sm" variant="outline"><a href={link} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Lihat seperti klien</a></Button>
      </div>
      {!number && <p className="text-sm text-muted-foreground">Nomor WhatsApp klien belum diisi, jadi salin tautannya.</p>}
      {said && <p role={said.error ? 'alert' : 'status'} className={`text-sm ${said.error ? 'text-danger' : 'text-success'}`}>{said.text}</p>}
    </div>
  );
}
