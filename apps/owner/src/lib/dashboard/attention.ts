import type { BriefRead, InboundRequestRead, InvoiceOverview, LeadRead, PaymentRead, ProjectOverview, QuotationRead, QuotationVersionRead, TestimonialRead, WorkRecordRead } from '@ruang-digital/types';

export type AttentionKind = 'invoice' | 'inbox' | 'lead' | 'quotation' | 'project' | 'task' | 'testimonial' | 'record' | 'brief' | 'feedback' | 'invitation' | 'purchase' | 'mail' | 'demo';
export interface AttentionItem { id: string; kind: AttentionKind; title: string; detail: string; href: string; late: boolean; amount?: number }

export interface DashboardInput {
  today: string;
  invoices: InvoiceOverview[];
  requests: InboundRequestRead[];
  leads: LeadRead[];
  projects: ProjectOverview[];
  tasks: Array<{ id: string; project_id: string; title: string; due_date: string | null; project_name: string }>;
  testimonials?: Array<Pick<TestimonialRead, 'id' | 'source' | 'author_name' | 'submitted_at' | 'published_at' | 'project_id'>>;
  records?: WorkRecordRead[];
  briefs?: BriefRead[];
  invitations?: Array<{ id: string; title: string; number: number }>;
  purchases?: Array<{ id: string; number: number; buyer_name: string; amount: number }>;
  demos?: Array<{ id: string; number: number; business: string; town: string; status: string; choice: string | null }>;
  mails?: Array<{ id: string; kind: string; ref_id: string; to_email: string }>;
  feedback?: Array<{ id: string; title: string; created_at: string }>;
  quotations: Array<{ quotation: QuotationRead; latestVersion: QuotationVersionRead | null }>;
}

const OPEN_INVOICE = ['ISSUED', 'PARTIALLY_PAID', 'OVERDUE'];
const MAIL_NAME: Record<string, string> = { ORDER: 'Tanda pesanan diterima', RECEIPT: 'Tanda terima project. Buka projectnya, lalu tekan Kirim lagi.', BILL: 'Invoice pelunasan. Tekan Kirim lagi.', PAID: 'Ucapan lunas. Tekan Kirim lagi.', PURCHASE: 'Invoice dan unduhan. Tekan Kirim lagi.', DEMO: 'Tautan demo. Tekan Kirim lagi.' };
const CLOSED_LEAD = ['CONVERTED', 'NOT_QUALIFIED', 'LOST'];
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
const when = (today: string, date: string) => {
  const left = days(today, date);
  return left === 0 ? 'hari ini' : left === 1 ? 'besok' : left > 0 ? `${left} hari lagi` : `lewat ${-left} hari`;
};

export const isOpenInvoice = (invoice: InvoiceOverview) => !invoice.is_practice && OPEN_INVOICE.includes(invoice.payment_status);

/** What the owner should act on now: late first, then today, then the rest. Dates are Jakarta YYYY-MM-DD. */
export function attentionItems({ today, invoices, requests, leads, quotations, projects, tasks, testimonials = [], records = [], briefs = [], feedback = [], invitations = [], purchases = [], mails = [], demos = [] }: DashboardInput): AttentionItem[] {
  const items: Array<AttentionItem & { order: number }> = [];
  for (const invoice of invoices) {
    if (invoice.is_practice) continue;
    const href = `/finance/invoices/${invoice.id}`;
    if (invoice.status === 'DRAFT') items.push({ id: invoice.id, kind: 'invoice', title: `Invoice ${invoice.client_name} masih draft`, detail: 'Terbitkan supaya bisa dibayar.', href, late: false, amount: Number(invoice.total), order: 6 });
    else if (isOpenInvoice(invoice) && invoice.due_date && days(today, invoice.due_date) <= 3) {
      const left = days(today, invoice.due_date);
      items.push({ id: invoice.id, kind: 'invoice', title: `${invoice.invoice_number}, ${invoice.client_name}`, detail: `Jatuh tempo ${when(today, invoice.due_date)}`, href, late: left < 0, amount: Number(invoice.balance), order: left });
    }
  }
  for (const request of requests) if (request.status === 'NEW') items.push({ id: request.id, kind: 'inbox', title: `Permintaan baru dari ${request.sender_name}`, detail: request.company_name || 'Belum dibaca', href: `/inbox/${request.id}`, late: false, order: 0 });
  // Two weeks is enough of a reminder; not publishing one is a valid answer too.
  for (const item of testimonials) if (item.source !== 'OWNER' && item.submitted_at && !item.published_at && days(item.submitted_at.slice(0, 10), today) <= 14) items.push({ id: item.id, kind: 'testimonial', title: `${item.source === 'VISITOR' ? 'Ulasan pengunjung' : 'Testimoni baru'} dari ${item.author_name}`, detail: 'Baca dulu, lalu tampilkan di situs kalau cocok.', href: '/projects/testimonials', late: false, order: 2 });
  // Someone who paid is waiting for his files, so this comes before everything else.
  for (const item of purchases) items.push({ id: item.id, kind: 'purchase', title: `${item.buyer_name} bilang sudah membayar`, detail: `Pembelian nomor ${item.number}. Cari uangnya, lalu tekan sekali.`, href: '/sales/orders', late: false, amount: item.amount, order: -1 });
  for (const mail of mails) items.push({ id: mail.id, kind: 'mail', title: `Email ke ${mail.to_email} belum terkirim`, detail: MAIL_NAME[mail.kind] ?? 'Email ke klien', href: mail.kind === 'PURCHASE' ? '/sales/orders' : mail.kind === 'DEMO' ? '/sales/demos' : ['BILL', 'PAID'].includes(mail.kind) ? `/finance/invoices/${mail.ref_id}` : mail.kind === 'ORDER' ? `/inbox/${mail.ref_id}` : '/projects', late: false, order: 0 });
  for (const item of demos) items.push({ id: item.id, kind: 'demo', title: item.status === 'WAITING' ? `${item.business} minta demo khusus` : `${item.business} cocok dengan demonya`, detail: item.status === 'WAITING' ? `Dari ${item.town}. Baca ceritanya, lalu buatkan.` : `Pilih yang ${item.choice === 'PAID' ? 'berbayar' : 'gratis'}. Hubungi selagi hangat.`, href: '/sales/demos', late: false, order: item.status === 'WAITING' ? 1 : 0 });
  for (const item of invitations) items.push({ id: item.id, kind: 'invitation', title: `Undangan U-${item.number}, ${item.title}`, detail: 'Menunggu pembayaran. Tayangkan setelah uangnya masuk.', href: '/sales/invitations', late: false, order: 2 });
  for (const item of feedback) items.push({ id: item.id, kind: 'feedback', title: `Masukan untuk ${item.title}`, detail: 'Dari pengunjung situs. Baca, lalu tandai selesai.', href: '/projects/portfolio#masukan', late: false, order: 3 });
  for (const lead of leads) {
    if (lead.archived_at || CLOSED_LEAD.includes(lead.status) || !lead.follow_up_date) continue;
    const left = days(today, lead.follow_up_date);
    if (left <= 1) items.push({ id: lead.id, kind: 'lead', title: `Hubungi ${lead.contact_name}`, detail: `${lead.title}, ${when(today, lead.follow_up_date)}`, href: `/crm/leads/${lead.id}`, late: left < 0, order: left });
  }
  for (const { quotation, latestVersion } of quotations) {
    if (!latestVersion || quotation.is_practice) continue;
    const name = quotation.quotation_number ?? 'Penawaran baru';
    const href = `/sales/quotations/${quotation.id}`;
    if (latestVersion.accepted_at && !invoices.some((invoice) => invoice.quotation_version_id === latestVersion.id && invoice.payment_status !== 'VOID')) items.push({ id: quotation.id, kind: 'quotation', title: `${name} disetujui klien`, detail: 'Buat invoice untuk memulai.', href, late: false, amount: Number(latestVersion.total), order: 0 });
    else if (latestVersion.status === 'DRAFT') items.push({ id: quotation.id, kind: 'quotation', title: `${name} masih draft`, detail: 'Selesaikan lalu terbitkan.', href, late: false, amount: Number(latestVersion.total), order: 7 });
    else if (['ISSUED', 'SENT', 'NEGOTIATION'].includes(latestVersion.status) && latestVersion.valid_until) {
      const left = days(today, latestVersion.valid_until);
      if (left >= 0 && left <= 3) items.push({ id: quotation.id, kind: 'quotation', title: `${name} hampir habis masa berlakunya`, detail: `Berlaku sampai ${when(today, latestVersion.valid_until)}`, href, late: false, amount: Number(latestVersion.total), order: left });
    }
  }
  for (const project of projects) {
    const href = `/projects/${project.id}`;
    if (['COMPLETED', 'CANCELLED', 'ON_HOLD'].includes(project.status)) continue;
    const left = project.deadline ? days(today, project.deadline) : null;
    if (project.status === 'BLOCKED') items.push({ id: project.id, kind: 'project', title: `${project.name} macet`, detail: project.status_note ?? '', href, late: true, order: Math.min(left ?? 0, 0) });
    else if (left !== null && left <= 3) items.push({ id: project.id, kind: 'project', title: project.name, detail: `Tenggat proyek ${when(today, project.deadline!)}, baru ${project.progress}%`, href, late: left < 0, order: left });
  }
  // A month is enough: after that the memory of the work fades and so does the reminder.
  for (const project of projects) if (project.status === 'COMPLETED' && days(project.status_changed_at.slice(0, 10), today) <= 30 && !testimonials.some((item) => item.project_id === project.id)) items.push({ id: `${project.id}-kata`, kind: 'testimonial', title: `Minta testimoni dari ${project.client_name}`, detail: `${project.name} sudah selesai. Tautannya tinggal dikirim.`, href: `/projects/testimonials?proyek=${project.id}`, late: false, order: 5 });
  for (const task of tasks) if (task.due_date && days(today, task.due_date) <= 0) items.push({ id: task.id, kind: 'task', title: task.title, detail: `${task.project_name}, tenggat ${when(today, task.due_date)}`, href: `/projects/${task.project_id}`, late: days(today, task.due_date) < 0, order: days(today, task.due_date) });
  for (const record of records) {
    const left = record.end_date ? days(today, record.end_date) : null;
    const add = (href: string, detail: string, late = (left ?? 0) < 0, order = left ?? 0) => items.push({ id: record.id, kind: 'record', title: record.title, detail, href, late, order });
    if (record.kind === 'INCIDENT' && record.status === 'OPEN') add('/operations/incidents', `Gangguan belum beres${record.start_date && record.start_date < today ? `, sejak ${days(record.start_date, today)} hari lalu` : ''}`, true, 0);
    else if (left === null) continue;
    else if (record.kind === 'MAINTENANCE' && record.status === 'ACTIVE' && left <= 3) add('/operations/maintenance', `Perawatan terjadwal ${when(today, record.end_date!)}`);
    else if (record.kind === 'CONTRACT' && record.status === 'ACTIVE' && left <= 30) add('/operations/contracts', `Kontrak berakhir ${when(today, record.end_date!)}`);
    else if (record.kind === 'PRODUCT' && record.status === 'ACTIVE' && left <= 30) add('/operations/products', `Domain berakhir ${when(today, record.end_date!)}`);
    else if (record.kind === 'REQUEST' && ['OPEN', 'DOING'].includes(record.status) && left <= 1) add('/projects/requests', `Permintaan klien, janji selesai ${when(today, record.end_date!)}`);
  }
  for (const brief of briefs) if (brief.status === 'READY') items.push({ id: brief.id, kind: 'brief', title: `R-${brief.number}, ${brief.title}`, detail: 'Rancangannya siap. Buat penawarannya.', href: `/sales/briefs/${brief.id}`, late: false, order: 4 });
  return items.sort((a, b) => a.order - b.order).map(({ order: _order, ...item }) => item);
}

const jakartaMonth = (value: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date(value)).slice(0, 7);

export interface MonthlyMoney { labels: string[]; received: number[]; billed: number[] }

/** Received and billed money per month, oldest first, ending with the month of `today`. Practice documents, test and reversed payments and void invoices never count. */
export function monthlyMoney(payments: PaymentRead[], invoices: InvoiceOverview[], today: string, count = 6): MonthlyMoney {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  const months = Array.from({ length: count }, (_, index) => new Date(Date.UTC(year, month - count + index, 1)));
  const keys = months.map((date) => date.toISOString().slice(0, 7));
  const total = (rows: Array<{ at: string; amount: number }>) => keys.map((key) => rows.filter((row) => jakartaMonth(row.at) === key).reduce((sum, row) => sum + Number(row.amount), 0));
  return {
    labels: months.map((date) => new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(date)),
    received: total(payments.filter((payment) => payment.status === 'VALID' && !payment.is_test).map((payment) => ({ at: payment.paid_at, amount: payment.amount }))),
    billed: total(invoices.flatMap((invoice) => (invoice.status === 'ISSUED' && invoice.issued_at && !invoice.is_practice ? [{ at: invoice.issued_at, amount: invoice.total }] : []))),
  };
}
