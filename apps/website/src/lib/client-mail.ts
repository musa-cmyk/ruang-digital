import { billMail, demoMail, findModel, invoicePdf, orderMail, paidMail, PAY_WAY_NAME, practiceMail, purchaseMail, receiptMail, receiptSheet, rupiah, testMail, type InvoiceSheet, type Mail, type MailFrom, type MailProblem, type ReceiptRead } from '@ruang-digital/business';
import { callDatabase } from './database';
import { getInvoice } from './invoice';
import { invoiceFile, paper, SITE_NAME } from './invoice-file';
import { SITE, whatsappLink } from './site';
import { GMAIL, MailError, sendLetter } from './smtp';

type Taken = { to: string; account: { address: string; secret: string } | null; business: InvoiceSheet['business'] | null } & (
  | { kind: 'ORDER'; data: { client: string; about: string; number: number; at: string; token: string } }
  | { kind: 'RECEIPT'; data: ReceiptRead }
  | { kind: 'BILL' | 'PAID'; data: { invoice_token: string } }
  | { kind: 'PURCHASE'; data: { client: string; title: string; token: string; amount: number; way: string | null; invoice_token: string | null } }
  | { kind: 'DEMO'; data: { business: string; model: string | null; custom: boolean; token: string; until: string } }
  | { kind: 'TEST'; data: object });
interface Ready { mail: Mail; file?: { name: string; bytes: Uint8Array } }

const day = (value: string | null | undefined) => (value ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value)) : 'Belum ditentukan');
const need = <T,>(value: T | null | undefined, what: string): T => { if (value === null || value === undefined) throw new Error(what); return value; };

async function write(job: Taken): Promise<Ready> {
  const from: MailFrom = { name: SITE.name, site: SITE_NAME, whatsapp: whatsappLink('Halo Ruang Digital, saya mau tanya soal email dari kalian.') };
  if (job.kind === 'TEST') return { mail: testMail(from) };
  if (job.kind === 'DEMO') return { mail: demoMail(from, { business: job.data.business, model: findModel(job.data.model)?.name ?? 'Dibuat khusus', custom: job.data.custom, until: day(job.data.until), link: `${SITE.url}/demo/${job.data.token}` }) };
  if (job.kind === 'ORDER') return { mail: orderMail(from, { client: job.data.client, about: job.data.about, number: `R-${job.data.number}`, date: day(job.data.at), link: `${SITE.url}/pesanan/${job.data.token}` }) };
  if (job.kind === 'RECEIPT') {
    const { sheet, number, practice, client } = job.data, project = need(sheet.project, 'project'), left = Number(sheet.total) - Number(sheet.paid);
    const mail = receiptMail(from, { client: client.name, name: project.name, number, price: rupiah(Number(sheet.total)), paid: rupiah(Number(sheet.paid)), left: left > 0 ? rupiah(left) : null, deadline: day(project.deadline), link: `${SITE.url}/pesanan/${project.token}` });
    return { mail: practice ? practiceMail(mail) : mail, file: { name: `Tanda Terima ${number}.pdf`, bytes: invoicePdf(receiptSheet(job.data, paper(job.business), SITE.url)) } };
  }
  const token = need(job.data.invoice_token, 'invoice_token'), invoice = need(await getInvoice(token), 'invoice'), number = invoice.invoice_number;
  const done = (mail: Mail): Ready => ({ mail: number.startsWith('UJI-') ? practiceMail(mail) : mail, file: invoiceFile(invoice, token) });
  if (job.kind === 'PURCHASE') return done(purchaseMail(from, { client: job.data.client, items: job.data.title, invoice: number, total: rupiah(Number(job.data.amount)), way: PAY_WAY_NAME[job.data.way ?? ''] ?? 'Transfer', link: `${SITE.url}/beli/${job.data.token}` }));
  const agreed = need(invoice.project_sheet, 'sheet'), project = need(agreed.project, 'project'), price = rupiah(Number(agreed.total)), who = { client: invoice.client_name, name: project.name, invoice: number, price };
  if (job.kind === 'PAID') return done(paidMail(from, { ...who, link: `${SITE.url}/pesanan/${project.token}` }));
  return done(billMail(from, { ...who, paid: rupiah(Number(agreed.paid)), left: rupiah(Number(agreed.total) - Number(agreed.paid) - Number(invoice.credited ?? 0)), due: day(invoice.due_date), link: `${SITE.url}/bayar/${token}` }));
}

/** Writes and sends one waiting email. Asking twice sends one, because the database hands it out once. */
export async function sendClientMail(id: string): Promise<'SENT' | 'NOTHING' | MailProblem> {
  const job = await callDatabase<Taken | null>('take_client_mail', { p_id: id });
  if (!job) return 'NOTHING';
  let problem: MailProblem | null = null;
  try {
    if (!job.account) throw new MailError('LOGIN', 'no_account');
    const { mail, file } = await write(job);
    // Only a try-out on a laptop names another server.
    const [host, port] = (process.env.MAIL_SERVER ?? '').split(':');
    await sendLetter({ from: { name: SITE.name, address: job.account.address }, to: job.to, mail, file }, job.account.secret, host && port ? { host, port: Number(port) } : GMAIL);
  } catch (error) {
    problem = error instanceof MailError ? error.problem : 'CONTENT';
    console.error('client_mail_failed', job.kind, error instanceof Error ? error.message : 'unknown');
  }
  await callDatabase('finish_client_mail', { p_id: id, p_problem: problem });
  return problem ?? 'SENT';
}

/** The first complete form of an order is answered with a thank-you. Never stops the visitor's request. */
export async function thankForOrder(token: string): Promise<void> {
  try { const id = await callDatabase<string | null>('line_up_order_mail', { p_token: token }); if (id) await sendClientMail(id); }
  catch (error) { console.error('order_mail_failed', error instanceof Error ? error.message : 'unknown'); }
}

/** Lines up the email with the link of a new demo. Null: no email today, because the mailbox is off, the robot check did not load, or the day's share is gone. */
export async function lineUpDemoLink(token: string): Promise<string | null> {
  try { return await callDatabase<string | null>('line_up_demo_mail', { p_token: token }); }
  catch (error) { console.error('demo_mail_failed', error instanceof Error ? error.message : 'unknown'); return null; }
}
