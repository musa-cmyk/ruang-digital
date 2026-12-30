'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, MailCheck, MailWarning } from 'lucide-react';
import { MAIL_PROBLEM } from '@ruang-digital/business';
import type { ClientMailKind } from '@ruang-digital/types';
import { Button } from '@ruang-digital/ui/components/button';
import { shortDate } from '@/lib/finance/format';
import { sendMailAction } from '@/lib/mails/actions';
import type { MailState } from '@/lib/mails/service';

/** Whether this email went out, and the one button to send it (again). Without an address it says where to write one. */
export function MailNote({ kind, refId, mail, email, clientId }: { kind: ClientMailKind; refId: string; mail: MailState | null; email: string | null; clientId?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  if (!email && mail?.status !== 'SENT') return <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><Mail className="size-4 shrink-0" aria-hidden="true" /><span>Klien ini belum punya email.</span>{clientId && <Link href={`/crm/clients/${clientId}`} className="font-medium text-accent-text hover:underline">Isi emailnya</Link>}</p>;
  const sent = mail?.status === 'SENT', Icon = sent ? MailCheck : mail ? MailWarning : Mail;
  const words = sent ? `Email terkirim ke ${mail.to_email}, ${shortDate(mail.sent_at ?? mail.created_at)}` : mail?.status === 'FAILED' ? `Email belum terkirim. ${MAIL_PROBLEM[mail.problem ?? 'CONNECTION']}` : mail ? `Email untuk ${mail.to_email} sedang dikirim` : `Belum dikirim ke ${email}`;
  const send = () => { setError(''); start(async () => {
    try { const result = await sendMailAction(kind, refId); if (!result.success) setError(result.error.message); router.refresh(); }
    catch { setError('Koneksi terputus. Muat ulang halaman, lalu periksa hasilnya.'); }
  }); };
  return (
    <div className="space-y-1 text-sm">
      <p className={`flex flex-wrap items-center gap-2 ${mail?.status === 'FAILED' ? 'text-danger' : 'text-muted-foreground'}`}><Icon className={`size-4 shrink-0 ${sent ? 'text-success' : ''}`} aria-hidden="true" /><span>{words}</span>
        <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={send}>{pending ? 'Mengirim...' : mail ? 'Kirim lagi' : 'Kirim email'}</Button></p>
      {error && <p role="alert" className="text-danger">{error}</p>}
    </div>
  );
}
