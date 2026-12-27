import type { CrmResult, WorkRecordRead } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { listInboundRequests } from '../crm/inbox-service';
import { shiftMonth } from '../finance/money';
import { listCreditNotes, listInvoices, loadMoney } from '../finance/service';
import { listProjects } from '../projects/service';
import { listQuotationSummaries } from '../sales/quotations-service';
import { createClient } from '../supabase/server';
import { monthReport, type Report } from './month';

export async function loadReport(month: string): Promise<CrmResult<Report>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const [money, invoices, credits, requests, projects, quotations, visits, records] = await Promise.all([
    loadMoney(), listInvoices(), listCreditNotes(), listInboundRequests(), listProjects(), listQuotationSummaries(),
    supabase.from('site_visits').select('visitors').eq('workspace_id', owner.data.workspaceId).eq('path', '*').gte('day', `${month}-01`).lt('day', `${shiftMonth(month, 1)}-01`),
    supabase.from('work_records').select('*').in('kind', ['REQUEST', 'DEPLOYMENT', 'INCIDENT']),
  ]);
  if (!money.success) return money;
  if (!invoices.success) return invoices;
  if (!credits.success) return credits;
  if (!requests.success) return requests;
  if (!projects.success) return projects;
  if (!quotations.success) return quotations;
  if (visits.error || records.error) return { success: false, error: { code: 'DATABASE_ERROR', message: 'Laporan belum bisa dimuat. Coba lagi sebentar.' } };
  return { success: true, data: monthReport({ month, moves: money.data.moves, invoices: invoices.data, credits: credits.data, requests: requests.data, projects: projects.data, quotations: quotations.data, records: records.data as WorkRecordRead[], visitors: visits.data.reduce((sum, row) => sum + row.visitors, 0) }) };
}
