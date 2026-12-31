import type { SupabaseClient } from '@supabase/supabase-js';
import { getAuthorizedWorkspace } from '@/lib/crm/auth';
import { jakartaDate } from '@/lib/finance/format';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const TABLES = ['workspaces', 'user_profiles', 'business_profiles', 'bank_accounts', 'e_wallets', 'app_settings', 'briefs', 'work_records', 'credit_notes', 'clients', 'client_contacts', 'client_communications', 'inbound_requests', 'leads',
  'number_sequences', 'services', 'service_packages', 'service_package_features', 'quotations', 'quotation_versions', 'quotation_items', 'invoices', 'invoice_items', 'gateway_transactions',
  'payments', 'payment_allocations', 'projects', 'project_receipts', 'client_mails', 'milestones', 'tasks', 'portfolio_items', 'testimonials', 'work_ratings', 'work_feedback', 'cash_entries', 'store_products', 'price_list', 'invitations', 'box_items', 'box_keys', 'purchases', 'demos', 'site_visits', 'audit_logs'] as const;
/** Tables without an id column. */
const ORDER: Partial<Record<(typeof TABLES)[number], string>> = { gateway_transactions: 'order_id', site_visits: 'day,path', work_ratings: 'portfolio_item_id,visitor' };
/** Tables with columns the owner may not read. */
const COLUMNS: Partial<Record<(typeof TABLES)[number], string>> = { invitations: 'id,workspace_id,number,slug,kind,model,plan,wanted,data,is_hidden,created_at,updated_at,activated_at,expires_at' };
const PAGE = 1000;

/** Everything the owner may read, in one file. Read through the owner's own session, so the database rules still decide. */
export async function GET() {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return new Response('Sesi tidak punya akses. Silakan login kembali.', { status: 401 });

  // The generated types cannot follow a list of table names; the names above are fixed.
  const database = supabase as unknown as SupabaseClient;
  const data: Record<string, unknown[]> = {};
  for (const table of TABLES) {
    data[table] = [];
    for (let from = 0; ; from += PAGE) {
      const { data: rows, error } = await database.from(table).select(COLUMNS[table] ?? '*').order(ORDER[table] ?? 'id').range(from, from + PAGE - 1);
      // A backup with a hole in it is worse than none.
      if (error) { console.error('backup_failed', table, error.code); return new Response(`Cadangan belum bisa dibuat (bagian ${table}). Coba lagi sebentar.`, { status: 502 }); }
      data[table].push(...rows);
      if (rows.length < PAGE) break;
    }
  }
  return new Response(JSON.stringify({ aplikasi: 'Ruang Digital', dibuat: new Date().toISOString(), jumlah: Object.fromEntries(TABLES.map((table) => [table, data[table]!.length])), data }, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="cadangan-ruang-digital-${jakartaDate()}.json"`, 'Cache-Control': 'no-store' },
  });
}
