'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, MailCheck, MailX, Send } from 'lucide-react';
import type { CrmResult } from '@ruang-digital/types';
import { Button } from '@ruang-digital/ui/components/button';
import { useConfirm } from '@/components/crm/useConfirm';
import { removeMailAccountAction, saveMailAccountAction, sendMailAction } from '@/lib/mails/actions';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
const link = 'font-medium text-accent-text underline';

/** The app password goes in once and is never shown again, not even here. */
export function MailSection({ address, suggested }: { address: string | null; suggested: string }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [changing, setChanging] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const run = (work: () => Promise<CrmResult<null>>, done: string, after?: () => void) => { setMessage(null); start(async () => {
    try { const result = await work(); setMessage({ error: !result.success, text: result.success ? done : result.error.message }); if (result.success) after?.(); router.refresh(); }
    catch { setMessage({ error: true, text: 'Koneksi terputus. Coba lagi.' }); }
  }); };
  const save = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const form = event.currentTarget, data = new FormData(form); run(() => saveMailAccountAction(String(data.get('alamat')), String(data.get('sandi'))), 'Tersimpan. Sekarang kirim email uji.', () => { form.reset(); setChanging(false); }); };
  const off = async () => { if (await ask({ title: 'Matikan email ke klien?', description: 'Sandi aplikasinya dihapus dari sini. Tanda terima tetap dibuat, tetapi tidak dikirim lewat email.', confirmLabel: 'Matikan', variant: 'danger' })) run(removeMailAccountAction, 'Email ke klien dimatikan.'); };

  return (
    <div className="space-y-4 text-sm text-muted-foreground">
      {dialog}
      {address && !changing ? (
        <>
          <p className="flex items-center gap-2 text-foreground"><MailCheck className="size-4 text-success" aria-hidden="true" /><span>Dikirim dari <strong className="font-semibold" translate="no">{address}</strong></span></p>
          <div className="flex flex-wrap gap-2"><Button disabled={pending} onClick={() => run(() => sendMailAction('TEST', null), `Terkirim ke ${address}. Buka Gmail-mu, cek juga folder Spam.`)}><Send aria-hidden="true" />{pending ? 'Mengirim...' : 'Kirim email uji'}</Button>
            <Button variant="outline" disabled={pending} onClick={() => { setMessage(null); setChanging(true); }}><KeyRound aria-hidden="true" />Ganti sandi aplikasi</Button><Button variant="ghost" disabled={pending} onClick={() => void off()}><MailX aria-hidden="true" />Matikan</Button></div>
        </>
      ) : (
        <form onSubmit={save} className="space-y-4">
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>Masuk ke Gmail Ruang Digital, lalu nyalakan <a href="https://myaccount.google.com/signinoptions/twosv" target="_blank" rel="noopener noreferrer" className={link}>Verifikasi 2 Langkah</a> kalau belum.</li>
            <li>Buka <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" className={link}>Sandi aplikasi</a>, tulis nama bebas, lalu tekan Buat.</li>
            <li>Salin 16 huruf yang muncul, lalu tempel di bawah.</li>
          </ol>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Alamat Gmail<input name="alamat" type="email" required maxLength={200} defaultValue={address ?? suggested} autoComplete="off" className={field} /></label>
            <label>Sandi aplikasi (16 huruf)<input name="sandi" type="password" required maxLength={40} autoComplete="new-password" className={field} /></label>
          </div>
          <div className="flex flex-wrap gap-2"><Button type="submit" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan'}</Button>{address && <Button type="button" variant="outline" onClick={() => setChanging(false)}>Batal</Button>}</div>
        </form>
      )}
      {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? 'text-danger' : 'text-success'}>{message.text}</p>}
    </div>
  );
}
