import { COMPONENT_PACKS, TEMPLATE_CODES } from '@ruang-digital/business';
import { NAVIGATION_DOMAINS } from '@/components/shell/navigation';
import { getAuthorizedWorkspace } from '../crm/auth';
import { createClient } from '../supabase/server';
import { loadAttention } from './load';
import { menuCounts, menuGaps, type MenuStatus, type Setup } from './menu-status';

const SOLD = [...TEMPLATE_CODES, COMPONENT_PACKS.HALF.code, COMPONENT_PACKS.ALL.code];

export async function loadGaps(): Promise<MenuStatus['gaps']> {
  const supabase = await createClient(), owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return {};
  const workspace = owner.data.workspaceId, only = { count: 'exact', head: true } as const;
  const [services, files, products, bank, wallets, devices] = await Promise.all([
    supabase.from('services').select('id', only).eq('workspace_id', workspace).eq('is_active', true),
    supabase.from('box_items').select('code').eq('workspace_id', workspace).not('file_path', 'is', null).in('code', SOLD),
    supabase.from('store_products').select('id', only).eq('workspace_id', workspace).eq('is_published', true).is('buy_url', null),
    supabase.from('bank_accounts').select('id', only).eq('workspace_id', workspace).eq('status', 'ACTIVE'),
    supabase.from('e_wallets').select('id', only).eq('workspace_id', workspace).eq('is_active', true),
    supabase.from('push_devices').select('id', only).eq('workspace_id', workspace),
  ]);
  const count = (result: { count: number | null; error: unknown }) => (result.error ? null : result.count);
  const stocked = files.data?.map((row) => row.code), accounts = [count(bank), count(wallets)];
  const setup: Setup = { services: count(services), missingFiles: stocked ? SOLD.filter((code) => !stocked.includes(code)) : null, productsWithoutLink: count(products), payable: accounts.includes(null) ? null : accounts.some((number) => number! > 0), devices: count(devices) };
  return menuGaps(setup);
}

export async function loadMenuStatus(): Promise<MenuStatus> {
  const [{ items }, gaps] = await Promise.all([loadAttention(), loadGaps()]);
  return { counts: menuCounts(items, NAVIGATION_DOMAINS.flatMap((group) => group.items.map((item) => item.href))), gaps, total: items.length };
}
