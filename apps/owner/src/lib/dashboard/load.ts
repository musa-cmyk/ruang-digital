import { listInboundRequests } from '@/lib/crm/inbox-service';
import { listLeads } from '@/lib/crm/leads-service';
import { jakartaDate } from '@/lib/finance/format';
import { listInvoices } from '@/lib/finance/service';
import { listOpenTasks, listProjects } from '@/lib/projects/service';
import { listQuotationSummaries } from '@/lib/sales/quotations-service';
import { listTestimonials } from '@/lib/testimonials/service';
import { attentionItems } from './attention';

/** Everything that may need the owner's attention, plus the names of the parts that could not be loaded. */
export async function loadAttention() {
  const [invoices, requests, leads, quotations, projects, tasks, testimonials] = await Promise.all([listInvoices(), listInboundRequests(), listLeads(), listQuotationSummaries(), listProjects(), listOpenTasks(), listTestimonials()]);
  const parts = [[invoices, 'invoice'], [requests, 'inbox'], [leads, 'leads'], [quotations, 'penawaran'], [projects, 'proyek'], [tasks, 'tugas'], [testimonials, 'testimoni']] as const;
  const items = attentionItems({
    today: jakartaDate(),
    invoices: invoices.success ? invoices.data : [], requests: requests.success ? requests.data : [], leads: leads.success ? leads.data : [],
    quotations: quotations.success ? quotations.data : [], projects: projects.success ? projects.data : [], tasks: tasks.success ? tasks.data : [], testimonials: testimonials.success ? testimonials.data : [],
  });
  return { items, invoices, projects, missing: parts.filter(([result]) => !result.success).map(([, name]): string => name) };
}
