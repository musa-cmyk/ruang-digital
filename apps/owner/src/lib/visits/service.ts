import type { CrmResult } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { jakartaDate } from '../finance/format';
import { createClient } from '../supabase/server';
import type { VisitRow } from './summary';

/** Daily visitor counts of the public website for the last 30 days, page by page. */
export async function listVisits(): Promise<CrmResult<VisitRow[]>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const rows: VisitRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('site_visits').select('day,path,visitors').eq('workspace_id', owner.data.workspaceId).gte('day', jakartaDate(-29)).order('day').order('path').range(from, from + 999);
    if (error) return { success: false, error: { code: 'DATABASE_ERROR', message: 'Hitungan pengunjung belum bisa dimuat. Coba lagi sebentar.' } };
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < 1000) return { success: true, data: rows };
  }
}
