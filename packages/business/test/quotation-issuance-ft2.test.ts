import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(
  new URL('../../../supabase/migrations/20261009161500_quotation_issuance_rpc.sql', import.meta.url),
  'utf8',
);
const actionSource = readFileSync(new URL('../../../apps/owner/src/lib/sales/quotations-service.ts', import.meta.url), 'utf8');
const action = readFileSync(new URL('../../../apps/owner/src/lib/sales/actions.ts', import.meta.url), 'utf8');
const types = readFileSync(new URL('../../types/src/database.ts', import.meta.url), 'utf8');
const page = readFileSync(new URL('../../../apps/owner/src/components/sales/QuotationDetailClient.tsx', import.meta.url), 'utf8');

test('FT2 issuance is ONE trusted atomic RPC, no separate status or number API', () => {
  assert.match(migration, /create function public\.issue_quotation_version\(p_version_id uuid\)/i);
  assert.match(migration, /security definer\s+set search_path\s*=\s*''/i);
  assert.match(migration, /revoke all on function public\.issue_quotation_version\(uuid\) from public, anon, authenticated/i);
  assert.match(migration, /grant execute on function public\.issue_quotation_version\(uuid\) to authenticated/i);
  assert.match(actionSource, /\.rpc\('issue_quotation_version',\s*\{\s*p_version_id: versionId/i);
  assert.doesNotMatch(actionSource, /\.update\(\{\s*status:\s*'ISSUED'/i);
  assert.match(types, /issue_quotation_version:\s*\{\s*Args:\s*\{\s*p_version_id: string/);
  assert.match(action, /export async function issueQuotationVersionAction/);
});

test('FT2 issuance fails closed for missing identity, inactive or non-owner and cross-workspace quotation', () => {
  assert.match(migration, /v_actor := \(select auth\.uid\(\)\)/i);
  assert.match(migration, /v_actor is null/i);
  assert.match(migration, /role = 'OWNER'\s+and status = 'ACTIVE'/i);
  assert.match(migration, /v_quote\.workspace_id is distinct from v_workspace_id/i);
  assert.match(migration, /v_before\.status is distinct from 'DRAFT'/i);
  assert.match(migration, /set search_path = ''/i);
});

test('FT2 issuance controls concurrency, numbers, audit and idempotent retries', () => {
  assert.match(migration, /for update of q/i);
  assert.match(migration, /where id = p_version_id and quotation_id = v_quote\.id\s+for update/i);
  assert.match(migration, /private\.assign_quotation_number\(v_quote\.id\)/i);
  assert.match(migration, /if v_before\.status = 'ISSUED' then/i);
  assert.match(migration, /update public\.quotation_versions\s+set status = 'ISSUED'/i);
  assert.match(migration, /insert into public\.audit_logs\s*\(/i);
  assert.match(migration, /'ISSUE',\s*'quotation_versions'/i);
  assert.doesNotMatch(migration, /max\(.*\)\s*\+\s*1/i);
  assert.match(page, /await ask\(\{ title: 'Terbitkan penawaran ini\?'/);
});
