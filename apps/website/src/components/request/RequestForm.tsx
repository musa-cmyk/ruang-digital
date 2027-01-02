'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { findModel, WEBSITE_SERVICES, serviceLabel, validateWebsiteInquiry, type WebsiteInquiryErrors, type WebsiteServiceId } from '@ruang-digital/business';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CopyLink, rememberOrder } from '@/components/order/saved';
import { useRobot } from '@/components/robot/useRobot';
import { whatsappLink } from '@/lib/site';
import { SERVICES } from '@/lib/services';
import { keepStart } from './start';

type Status = { kind: 'idle' | 'sending' } | { kind: 'sent'; track: string | null } | { kind: 'failed'; message: string; whatsapp: string };

type Door = 'ask' | 'sure';
/** The database needs a sentence; the real story comes in the complete form. */
const SURE = 'Sudah yakin mau pesan. Formulir lengkapnya menyusul.';
const DOORS: Array<{ id: Door; title: string }> = [
  { id: 'ask', title: 'Masih tanya-tanya' },
  { id: 'sure', title: 'Sudah yakin mau pesan' },
];

export function RequestForm({ works }: { works: Array<{ slug: string; title: string }> }) {
  const router = useRouter();
  const robot = useRobot();
  const [door, setDoor] = useState<Door>('ask');
  const [from, setFrom] = useState<{ service?: WebsiteServiceId; message?: string; model?: string }>({});
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const work = works.find((item) => item.slug === query.get('karya'));
    const model = findModel(query.get('model'));
    setFrom({ service: WEBSITE_SERVICES.find((item) => item.id === query.get('layanan'))?.id ?? model?.service, model: model?.code, message: work ? `Saya mau aplikasi atau situs seperti ${work.title}. ` : model && `Saya tertarik dengan model ${model.code}, ${model.name}. ` });
    if (model || query.get('pintu') === 'pesan') setDoor('sure');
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
    const sure = door === 'sure';
    const data: Record<string, unknown> = { ...Object.fromEntries(new FormData(form)), submissionId: submissionId.current, ...(sure ? { sure, message: SURE } : { service: from.service ?? 'lainnya' }) };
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
      const response = await robot.send('/api/inbound', data);
      if (response.ok) {
        const { track = null } = (await response.json().catch(() => ({}))) as { track?: string | null };
        if (track) rememberOrder(track, service === 'lainnya' ? 'Pesananmu' : serviceLabel(service));
        if (track && sure) { keepStart({ model: from.model, story: from.model ? undefined : from.message }); router.push(`/pesanan/${track}/formulir`); return; }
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
        <h2>{door === 'sure' ? 'Pesananmu sudah kami catat' : 'Pertanyaanmu sudah terkirim'}</h2>
        <p>{door === 'sure' ? 'Tautan formulir lengkapnya kami kirim ke nomor WhatsApp yang kamu tulis.' : 'Kami akan membalas ke nomor WhatsApp yang kamu tulis.'}</p>
        {status.track && <><p>Simpan tautan ini. Di sana kamu bisa melihat sampai mana prosesnya, dan mengisi formulir lengkap kalau sudah cocok.</p><div className="actions"><Link className="button water button-dark" href={`/pesanan/${status.track}`}>Pantau pesanan</Link><CopyLink path={`/pesanan/${status.track}`} /></div></>}
        <button type="button" className="button water button-line" onClick={() => { submissionId.current = ''; setStatus({ kind: 'idle' }); }}>Kirim yang lain</button>
      </div>
    );
  }

  const field = (name: keyof WebsiteInquiryErrors) => ({ id: name, name, 'aria-invalid': errors[name] ? true : undefined, 'aria-describedby': errors[name] ? `${name}-error` : undefined });
  const problem = (name: keyof WebsiteInquiryErrors) => errors[name] && <span className="field-error" id={`${name}-error`}>{errors[name]}</span>;
  return (
    <form className="form" onSubmit={submit} noValidate>
      <fieldset className="doors">
        <legend>Kamu sudah sampai mana?</legend>
        {DOORS.map((item) => <label key={item.id}><input type="radio" name="pintu" value={item.id} checked={door === item.id} onChange={() => { setDoor(item.id); setErrors({}); }} /><span><img src={`/foto/${item.id === 'ask' ? 'diskusi' : 'tulis'}.webp`} alt="" width={1000} height={521} decoding="async" /><strong>{item.title}</strong></span></label>)}
        <Link href="/demo" className="doors-demo"><strong>Mau lihat dulu bentuknya?</strong><span className="button water button-lime">Buat demo gratis</span></Link>
      </fieldset>
      {door === 'sure' ? (
        <fieldset className="service-picks has-art">
          <legend>Apa yang mau dibuat?</legend>
          {WEBSITE_SERVICES.filter((item) => item.id !== 'lainnya').map(item => <label key={item.id}><input key={String(item.id === from.service)} type="radio" name="service" value={item.id} defaultChecked={item.id === from.service} aria-describedby={errors.service ? 'service-error' : undefined} /><img src={`/foto/${SERVICES.find((service) => service.id === item.id)?.photo ?? 'tulis'}.webp`} alt="" width={1000} height={600} loading="lazy" decoding="async" /><span>{item.label}</span></label>)}
          {problem('service')}
        </fieldset>
      ) : <div className="field"><label htmlFor="message">Pertanyaanmu</label><textarea key={from.message} {...field('message')} defaultValue={from.message} rows={5} maxLength={2800} placeholder="Contoh: Saya punya toko bangunan. Bisa dibuatkan catatan stok yang dibuka dari HP?" />{problem('message')}</div>}
      <div className="field-pair">
        <div className="field"><label htmlFor="name">Nama</label><input {...field('name')} autoComplete="name" maxLength={100} />{problem('name')}</div>
        <div className="field"><label htmlFor="phone">Nomor WhatsApp</label><input {...field('phone')} type="tel" inputMode="tel" autoComplete="tel" maxLength={25} />{problem('phone')}</div>
      </div>
      {door === 'sure' && <div className="field-pair">
        <div className="field"><label htmlFor="email">Email</label><input {...field('email')} type="email" autoComplete="email" maxLength={200} />{problem('email')}</div>
        <div className="field"><label htmlFor="company">Usaha atau lembaga (boleh kosong)</label><input {...field('company')} autoComplete="organization" maxLength={150} />{problem('company')}</div>
      </div>}
      <div className="trap" aria-hidden="true"><label htmlFor="situs">Jangan isi kolom ini</label><input id="situs" name="situs" tabIndex={-1} autoComplete="off" /></div>
      {status.kind === 'failed' && (
        <div className="form-failed" role="alert" ref={outcome} tabIndex={-1}>
          <p>{status.message} Tulisanmu masih ada di sini dan bisa dikirim lewat WhatsApp.</p>
          <a className="button water button-lime" href={status.whatsapp} target="_blank" rel="noopener noreferrer">Kirim lewat WhatsApp</a>
        </div>
      )}
      {robot.box}
      <button type="submit" className="button water button-dark" disabled={status.kind === 'sending'}>{status.kind === 'sending' ? 'Mengirim…' : door === 'sure' ? 'Lanjut ke formulir lengkap' : 'Kirim pertanyaan'}</button>
      <p className="form-note">{door === 'sure' ? 'Nama, nomor, dan emailmu hanya dipakai untuk pesanan ini. Tanda terima dan invoice dikirim lewat email.' : 'Nama dan nomormu hanya dipakai untuk membalas dan membahas kebutuhan ini.'} {door === 'sure' && <>Harganya bisa kamu baca dulu di <a href="/harga">halaman harga</a>. </>}<a href="/privasi">Baca soal privasi</a></p>
    </form>
  );
}
