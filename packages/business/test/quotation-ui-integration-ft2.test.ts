import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const listPage = read('../../../apps/owner/src/app/(shell)/sales/quotations/page.tsx');
const listClient = read('../../../apps/owner/src/components/sales/QuotationListClient.tsx');
const detailPage = read('../../../apps/owner/src/app/(shell)/sales/quotations/[id]/page.tsx');
const detailClient = read('../../../apps/owner/src/components/sales/QuotationDetailClient.tsx');
const actions = read('../../../apps/owner/src/lib/sales/actions.ts');
const service = read('../../../apps/owner/src/lib/sales/quotations-service.ts');

test('FT2 UI: create draft only requires the selected CRM source to load', () => {
  assert.match(listPage, /clientsLoaded=\{clients\.success\}/);
  assert.match(listPage, /leadsLoaded=\{leads\.success\}/);
  assert.doesNotMatch(listPage, /canCreate=\{clients\.success\s*&&\s*leads\.success\}/);
  assert.match(listClient, /const canCreate = source === 'CLIENT' \? clientsLoaded : leadsLoaded/);
  assert.match(listClient, /catch\s*\{[\s\S]*?Koneksi gagal/);
});

test('FT2 UI: issuing a quotation refuses to silently discard unsaved inputs', () => {
  assert.match(detailClient, /const hasUnsavedDetails = isDraft &&/);
  assert.match(detailClient, /const hasUnsubmittedItem = isDraft &&/);
  assert.match(detailClient, /function issue\(\)[\s\S]*if \(hasUnsavedChanges\)[\s\S]*issueQuotationVersionAction\(selected\.id\)/);
  assert.match(detailClient, /function createVersion\(\)[\s\S]*await ask\([\s\S]*hasUnsavedChanges \? ' Perubahan yang belum disimpan tidak ikut tersalin/);
  // Navigation/reload behavior is exercised by the real event guard in
  // apps/owner/test/mfa-boundaries.test.mjs, including sidebar navigation.
});

test('FT2 UI: printed draft is visibly a draft and recipient is source-backed', () => {
  assert.match(detailPage, /getClientById/);
  assert.match(detailPage, /getLeadById/);
  assert.match(detailClient, /Ditujukan kepada:/);
  assert.match(detailClient, /Masih draft\. Terbitkan dulu sebelum dikirim ke klien\./);
  assert.match(detailClient, /Cetak pratinjau draft/);
});

test('FT2: client RPC and server action preserve uncertain commit state on network errors', () => {
  assert.match(service, /Status penerbitan belum dapat dikonfirmasi/);
  assert.doesNotMatch(service, /Tidak ada nomor\/status resmi yang diubah/);
  assert.match(service, /\.rpc\('issue_quotation_version',/);
  assert.match(actions, /export async function issueQuotationVersionAction/);
  assert.match(actions, /revalidatePath\(`\/sales\/quotations\/\$\{result\.data\.quotation\.id\}`\)/);
});
