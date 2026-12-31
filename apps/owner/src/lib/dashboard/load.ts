import { listBriefs } from '@/lib/briefs/service';
import { listWaitingDemos } from '@/lib/demos/service';
import { listInboundRequests } from '@/lib/crm/inbox-service';
import { listLeads } from '@/lib/crm/leads-service';
import { jakartaDate } from '@/lib/finance/format';
import { listInvoices } from '@/lib/finance/service';
import { listWaitingInvitations } from '@/lib/invitations/service';
import { listOpenTasks, listProjects } from '@/lib/projects/service';
import { listOpenRecords } from '@/lib/records/service';
import { listNewFeedback } from '@/lib/portfolio/opinions';
import { listQuotationSummaries } from '@/lib/sales/quotations-service';
import { listStuckMails } from '@/lib/mails/service';
import { listClaimedPurchases } from '@/lib/purchases/service';
import { listTestimonials } from '@/lib/testimonials/service';
import { attentionItems } from './attention';

/** Everything that may need the owner's attention, plus the names of the parts that could not be loaded. */
export async function loadAttention() {
  const [invoices, requests, leads, quotations, projects, tasks, testimonials, records, briefs, feedback, invitations, purchases, mails, demos] = await Promise.all([listInvoices(), listInboundRequests(), listLeads(), listQuotationSummaries(), listProjects(), listOpenTasks(), listTestimonials(), listOpenRecords(), listBriefs(), listNewFeedback(), listWaitingInvitations(), listClaimedPurchases(), listStuckMails(), listWaitingDemos()]);
  const parts = [[invoices, 'invoice'], [requests, 'inbox'], [leads, 'leads'], [quotations, 'penawaran'], [projects, 'proyek'], [tasks, 'tugas'], [testimonials, 'testimoni'], [records, 'operasional'], [briefs, 'rancangan'], [feedback, 'masukan karya'], [invitations, 'undangan'], [purchases, 'pembelian'], [mails, 'email'], [demos, 'demo']] as const;
  const items = attentionItems({
    today: jakartaDate(),
    invoices: invoices.success ? invoices.data : [], requests: requests.success ? requests.data : [], leads: leads.success ? leads.data : [],
    quotations: quotations.success ? quotations.data : [], projects: projects.success ? projects.data : [], tasks: tasks.success ? tasks.data : [], testimonials: testimonials.success ? testimonials.data : [], records: records.success ? records.data : [], briefs: briefs.success ? briefs.data : [], feedback: feedback.success ? feedback.data : [], invitations: invitations.success ? invitations.data : [], purchases: purchases.success ? purchases.data : [], mails: mails.success ? mails.data : [], demos: demos.success ? demos.data : [],
  });
  return { items, invoices, projects, missing: parts.filter(([result]) => !result.success).map(([, name]): string => name) };
}
