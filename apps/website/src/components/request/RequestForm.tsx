'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { WEBSITE_SERVICES, serviceLabel, validateWebsiteInquiry, type WebsiteInquiryErrors, type WebsiteServiceId } from '@ruang-digital/business';
import Link from 'next/link';
import { CopyLink, rememberOrder } from '@/components/order/saved';
import { whatsappLink } from '@/lib/site';

type Status = { kind: 'idle' | 'sending' } | { kind: 'sent'; track: string | null } | { kind: 'failed'; message: string; whatsapp: string };

export function RequestForm({ works }: { works: Array<{ slug: string; title: string }> }) {
  const [from, setFrom] = useState<{ service?: WebsiteServiceId; message?: string }>({});
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const work = works.find((item) => item.slug === query.get('karya'));
    setFrom({ service: WEBSITE_SERVICES.find((item) => item.id === query.get('layanan'))?.id, message: work && `Saya mau aplikasi atau situs seperti ${work.title}. ` });
  }, [works]);
  const submissionId = useRef('');
  const outcome = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<WebsiteInquiryErrors>({});
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  useEffect(() => { if (status.kind === 'sent' || status.kind === 'failed') outcome.current?.focus(); }, [status]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status.kind === 'sending') return;
    const form = event.currentTarget;
    submissionId.current ||= crypto.randomUUID();
    const data = { ...Object.fromEntries(new FormData(form)), submissionId: submissionId.current };
    const checked = validateWebsiteInquiry(data);
    if (!checked.valid) {
      setErrors(checked.errors);
      [...form.elements].find((element): element is HTMLInputElement => 'name' in element && String(element.name) in checked.errors)?.focus();
      return;
    }
    setErrors({});
    setStatus({ kind: 'sending' });
    const { name, company, service, budget, message } = checked.value;
    const opening = `Halo Ruang Digital, saya ${name}${company ? ` dari ${company}` : ''}.\nKebutuhan: ${serviceLabel(service)}${budget ? `\nPerkiraan anggaran: ${budget}` : ''}`;
    const whatsapp = whatsappLink(`${opening}\n\n${message}`.slice(0, 1800));
    try {
      const response = await fetch('/api/inbound', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (response.ok) {
        const { track = null } = (await response.json().catch(() => ({}))) as { track?: string | null };
        if (track) rememberOrder(track, service === 'lainnya' ? 'Pesananmu' : serviceLabel(service));
        setStatus({ kind: 'sent', track });
        return;
      }
      const body = (await response.json().catch(() => null)) as { message?: string; errors?: WebsiteInquiryErrors } | null;
      if (body?.errors) setErrors(body.errors);
      setStatus({ kind: 'failed', message: body?.message ?? 'Form belum bisa terkirim.', whatsapp });
    } catch {
      setStatus({ kind: 'failed', message: 'Koneksi terputus sebelum form terkirim.', whatsapp });
    }
  }

  if (status.kind === 'sent') {
    return (
      <div className="form-sent" ref={outcome} tabIndex={-1}>
        <h2>Kebutuhanmu sudah terkirim</h2>
        <p>Kami akan membalas ke nomor WhatsApp yang kamu tulis.</p>
        {status.track && <><p>Simpan tautan pesananmu. Di sana kamu bisa melihat sampai mana prosesnya, kapan saja.</p><div className="actions"><Link className="button water button-dark" href={`/pesanan/${status.track}`}>Pantau pesanan</Link><CopyLink path={`/pesanan/${status.track}`} /></div></>}
        <button type="button" className="button water button-line" onClick={() => { submissionId.current = ''; setStatus({ kind: 'idle' }); }}>Kirim kebutuhan lain</button>
      </div>
    );
  }

  const field = (name: keyof WebsiteInquiryErrors) => ({ id: name, name, 'aria-invalid': errors[name] ? true : undefined, 'aria-describedby': errors[name] ? `${name}-error` : undefined });
  const problem = (name: keyof WebsiteInquiryErrors) => errors[name] && <span className="field-error" id={`${name}-error`}>{errors[name]}</span>;
  return (
    <form className="form" onSubmit={submit} noValidate>
      <fieldset className="service-picks">
        <legend>Apa yang kamu butuhkan?</legend>
        {WEBSITE_SERVICES.map(item => <label key={item.id}><input key={String(item.id === from.service)} type="radio" name="service" value={item.id} defaultChecked={item.id === from.service} aria-describedby={errors.service ? 'service-error' : undefined} /><span>{item.label}</span></label>)}
        {problem('service')}
      </fieldset>
      <div className="field"><label htmlFor="message">Ceritakan kebutuhanmu</label><textarea key={from.message} {...field('message')} defaultValue={from.message} rows={6} maxLength={2800} placeholder="Contoh: Saya punya toko bangunan. Stok masih dicatat di buku dan sering selisih." />{problem('message')}</div>
      <div className="field-pair">
        <div className="field"><label htmlFor="name">Nama</label><input {...field('name')} autoComplete="name" maxLength={100} />{problem('name')}</div>
        <div className="field"><label htmlFor="phone">Nomor WhatsApp</label><input {...field('phone')} type="tel" inputMode="tel" autoComplete="tel" maxLength={25} />{problem('phone')}</div>
      </div>
      <div className="field-pair">
        <div className="field"><label htmlFor="company">Usaha atau lembaga (boleh kosong)</label><input {...field('company')} autoComplete="organization" maxLength={150} />{problem('company')}</div>
        <div className="field"><label htmlFor="budget">Perkiraan anggaran (boleh kosong)</label><input {...field('budget')} maxLength={60} />{problem('budget')}</div>
      </div>
      <div className="trap" aria-hidden="true"><label htmlFor="situs">Jangan isi kolom ini</label><input id="situs" name="situs" tabIndex={-1} autoComplete="off" /></div>
      {status.kind === 'failed' && (
        <div className="form-failed" role="alert" ref={outcome} tabIndex={-1}>
          <p>{status.message} Tulisanmu masih ada di sini dan bisa dikirim lewat WhatsApp.</p>
          <a className="button water button-lime" href={status.whatsapp} target="_blank" rel="noopener noreferrer">Kirim lewat WhatsApp</a>
        </div>
      )}
      <button type="submit" className="button water button-dark" disabled={status.kind === 'sending'}>{status.kind === 'sending' ? 'Mengirim…' : 'Kirim kebutuhan'}</button>
      <p className="form-note">Nama dan nomormu hanya dipakai untuk membalas dan membahas kebutuhan ini. <a href="/privasi">Baca soal privasi</a></p>
    </form>
  );
}
