import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RememberOrder } from '@/components/order/saved';
import Link from 'next/link';
import { getOrder, orderNow, orderTitle } from '@/lib/order';
import { getOrderForm } from '@/lib/order-form';
import { isLinkToken } from '@/lib/quotation';
import { whatsappLink } from '@/lib/site';

export const metadata: Metadata = { title: 'Pantau pesanan', robots: { index: false, follow: false }, referrer: 'no-referrer' };
export const dynamic = 'force-dynamic';

const date = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));
const STEPS = [['SENT', 'Kebutuhan terkirim'], ['TALK', 'Dibahas'], ['QUOTE', 'Penawaran'], ['WORK', 'Dikerjakan'], ['DONE', 'Selesai']] as const;

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isLinkToken(token)) notFound();
  const [order, form] = await Promise.all([getOrder(token), getOrderForm(token).catch(() => null)]);
  if (!order) notFound();
  const formOpen = form?.state === 'OPEN' && (order.step === 'SENT' || order.step === 'TALK');
  const { project, quotation, invoices } = order;
  const now = orderNow(order);
  const title = orderTitle(order);
  const closed = order.step === 'CLOSED';
  // A step that never happened is left out, not ticked.
  const steps = STEPS.filter(([step]) => step === order.step || (step === 'SENT' || step === 'TALK' ? Boolean(order.sent_at) : step === 'QUOTE' ? Boolean(quotation) || !project : true));
  const at = steps.findIndex(([step]) => step === order.step);
  const unpaid = invoices.filter((invoice) => !invoice.paid);
  return (
    <section className="wrap order">
      <RememberOrder token={token} title={title} />
      <div className="order-head">
        <h1>{title}</h1>
        {order.sent_at && <p className="lead">{`Kebutuhan dikirim ${date(order.sent_at)}.`}</p>}
      </div>
      <aside className={order.step === 'DONE' ? 'invoice-pay is-done' : 'invoice-pay'}>
        <div className="order-now"><p>Status sekarang</p><h2>{now.label}</h2></div>
        <p>{now.text}</p>
        {project?.note && <div className="order-note"><p>Pesan dari kami</p><blockquote translate="no">{project.note}</blockquote>{project.note_at && <p>{date(project.note_at)}</p>}</div>}
        {formOpen && <Link className="button water button-lime" href={`/pesanan/${token}/formulir`}>{form.sent_at ? 'Ubah formulir' : 'Isi formulir lengkap'}</Link>}
        {formOpen && !form.sent_at && <p>Sudah cocok dan mau lanjut? Isi formulir ini supaya rancangannya pas.</p>}
        {quotation?.state === 'OPEN' && <a className="button water button-lime" href={`/penawaran/${quotation.token}`}>Baca penawaran</a>}
        {unpaid.map((invoice) => <a key={invoice.token} className="button water button-lime" href={`/bayar/${invoice.token}`}>{`Buka tagihan ${invoice.number}`}</a>)}
        <a className="button water order-chat" href={whatsappLink(`Halo Ruang Digital, saya mau bertanya soal pesanan ${title}.`)}>Tanya lewat WhatsApp</a>
      </aside>
      <div className="order-main">
        {!closed && (
          <ol className="order-steps">
            {steps.map(([step, label], index) => {
              const state = order.step === 'DONE' || index < at ? 'done' : index === at ? 'now' : 'next';
              return (
                <li key={step} className={`is-${state}`} aria-current={state === 'now' ? 'step' : undefined}>
                  <strong>{label}</strong>{state === 'done' && <span className="sr-only">Sudah</span>}
                  {step === 'WORK' && project && (
                    <div className="order-work">
                      <p>{`${project.progress}% selesai`}</p>
                      <div className="order-bar" role="progressbar" aria-label="Kemajuan pekerjaan" aria-valuenow={project.progress} aria-valuemin={0} aria-valuemax={100}><i style={{ transform: `scaleX(${project.progress / 100})` }} /></div>
                      <ul>{project.stages.map((stage, position) => <li key={position}><span translate="no">{stage.name}</span><span>{stage.progress >= 100 ? 'Selesai' : stage.progress > 0 ? `${stage.progress}%` : 'Belum mulai'}</span></li>)}</ul>
                      {project.deadline && order.step !== 'DONE' && <p>{`Perkiraan selesai ${date(project.deadline)}.`}</p>}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        {(quotation || invoices.length > 0) && (
          <div className="order-papers">
            <h2>Dokumen</h2>
            <ul>
              {quotation && <li><a href={`/penawaran/${quotation.token}`}>{`Penawaran ${quotation.number}`}</a><span>{quotation.state === 'ACCEPTED' ? 'Disetujui' : quotation.state === 'OPEN' ? 'Menunggu persetujuanmu' : 'Tidak berlaku'}</span></li>}
              {invoices.map((invoice) => <li key={invoice.token}><a href={`/bayar/${invoice.token}`}>{`Tagihan ${invoice.number}`}</a><span>{invoice.paid ? 'Lunas' : invoice.due_date ? `Jatuh tempo ${date(invoice.due_date)}` : 'Belum lunas'}</span></li>)}
            </ul>
          </div>
        )}
        <p className="order-private">Siapa pun yang memegang tautan halaman ini bisa melihat isinya, jadi simpan untuk dirimu sendiri.</p>
      </div>
    </section>
  );
}
