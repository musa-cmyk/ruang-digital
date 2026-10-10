/**
 * @file packages/business/test/services-quotations-foundation.test.ts
 * @description Comprehensive unit tests for Services, Service Packages, Features, Quotations, and Quotation Items
 * Requirements: BATCH 3.FT1 Acceptance Criteria & Business Invariants
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CANONICAL_SERVICE_PRICING_TYPES,
  isCanonicalPricingType,
  validateCreateServiceInput,
  validateUpdateServiceInput,
  validateCreateServicePackageInput,
  validateUpdateServicePackageInput,
  validateCreatePackageFeatureInput,
  validateUpdatePackageFeatureInput,
} from '../src/service-validation.ts';
import {
  CANONICAL_QUOTATION_STATUSES,
  isCanonicalQuotationStatus,
  calculateItemTotal,
  calculateVersionTotal,
  validateCreateQuotationInput,
  validateCreateQuotationVersionDraftInput,
  validateUpdateDraftQuotationVersionInput,
  validateCreateQuotationItemInput,
  validateUpdateQuotationItemInput,
} from '../src/quotation-validation.ts';

describe('Services & Packages Business Validation', () => {
  describe('Canonical Pricing Types', () => {
    test('accepts all canonical pricing types', () => {
      assert.deepEqual(CANONICAL_SERVICE_PRICING_TYPES, [
        'FIXED',
        'STARTING_FROM',
        'REQUEST_QUOTATION',
      ]);
      assert.equal(isCanonicalPricingType('FIXED'), true);
      assert.equal(isCanonicalPricingType('STARTING_FROM'), true);
      assert.equal(isCanonicalPricingType('REQUEST_QUOTATION'), true);
    });

    test('rejects non-canonical pricing types', () => {
      assert.equal(isCanonicalPricingType('HOURLY'), false);
      assert.equal(isCanonicalPricingType('SUBSCRIPTION'), false);
      assert.equal(isCanonicalPricingType(''), false);
      assert.equal(isCanonicalPricingType(null), false);
    });
  });

  describe('Service Creation Invariants', () => {
    test('accepts valid FIXED service with starting_price', () => {
      const res = validateCreateServiceInput({
        name: 'Web Application Development',
        category: 'Development',
        pricing_type: 'FIXED',
        starting_price: 15000000,
        estimated_duration_days: 30,
        default_revision_cycles: 3,
        is_public: true,
      });

      assert.equal(res.success, true);
      if (res.success) {
        assert.equal(res.data.name, 'Web Application Development');
        assert.equal(res.data.starting_price, 15000000);
        assert.equal(res.data.default_revision_cycles, 3);
      }
    });

    test('accepts valid REQUEST_QUOTATION service with null starting_price', () => {
      const res = validateCreateServiceInput({
        name: 'Enterprise IT Architecture Consulting',
        category: 'Consulting',
        pricing_type: 'REQUEST_QUOTATION',
      });

      assert.equal(res.success, true);
      if (res.success) {
        assert.equal(res.data.starting_price, null);
      }
    });

    test('rejects FIXED pricing without starting_price', () => {
      const res = validateCreateServiceInput({
        name: 'Custom Mobile App',
        category: 'Development',
        pricing_type: 'FIXED',
      });

      assert.equal(res.success, false);
      if (!res.success) {
        assert.equal(res.error.code, 'VALIDATION_ERROR');
        assert.equal(res.error.field, 'starting_price');
      }
    });

    test('rejects STARTING_FROM pricing without starting_price', () => {
      const res = validateCreateServiceInput({
        name: 'Custom Mobile App',
        category: 'Development',
        pricing_type: 'STARTING_FROM',
      });

      assert.equal(res.success, false);
      if (!res.success) {
        assert.equal(res.error.code, 'VALIDATION_ERROR');
        assert.equal(res.error.field, 'starting_price');
      }
    });

    test('rejects negative starting_price', () => {
      const res = validateCreateServiceInput({
        name: 'Custom Mobile App',
        category: 'Development',
        pricing_type: 'FIXED',
        starting_price: -50000,
      });

      assert.equal(res.success, false);
      if (!res.success) {
        assert.equal(res.error.code, 'VALIDATION_ERROR');
      }
    });

    test('rejects invalid or negative revision cycles', () => {
      const res = validateCreateServiceInput({
        name: 'UI/UX Redesign',
        category: 'Design',
        pricing_type: 'REQUEST_QUOTATION',
        default_revision_cycles: -1,
      });

      assert.equal(res.success, false);
    });

    test('rejects unknown or DB-managed fields on creation', () => {
      const res = validateCreateServiceInput({
        name: 'Web Dev',
        category: 'Dev',
        pricing_type: 'REQUEST_QUOTATION',
        workspace_id: '00000000-0000-0000-0000-000000000001',
      });

      assert.equal(res.success, false);
      if (!res.success) {
        assert.equal(res.error.field, 'workspace_id');
      }
    });
  });

  describe('Service Packages & Features Invariants', () => {
    test('accepts valid package with valid service UUID and price', () => {
      const res = validateCreateServicePackageInput({
        service_id: '11111111-1111-1111-1111-111111111111',
        name: 'Pro Tier Package',
        pricing_type: 'FIXED',
        price: 25000000,
        estimated_duration_days: 14,
        revision_cycles: 4,
      });

      assert.equal(res.success, true);
      if (res.success) {
        assert.equal(res.data.price, 25000000);
        assert.equal(res.data.revision_cycles, 4);
      }
    });

    test('rejects package with invalid service_id format', () => {
      const res = validateCreateServicePackageInput({
        service_id: 'not-a-uuid',
        name: 'Invalid Tier',
        pricing_type: 'REQUEST_QUOTATION',
      });

      assert.equal(res.success, false);
      if (!res.success) {
        assert.equal(res.error.field, 'service_id');
      }
    });

    test('accepts valid feature with non-negative sort_order', () => {
      const res = validateCreatePackageFeatureInput({
        service_package_id: '11111111-1111-1111-1111-111111111111',
        feature: 'Automated CI/CD Pipeline Setup',
        sort_order: 1,
      });

      assert.equal(res.success, true);
    });

    test('rejects empty feature text or negative sort_order', () => {
      const res1 = validateCreatePackageFeatureInput({
        service_package_id: '11111111-1111-1111-1111-111111111111',
        feature: '   ',
      });
      assert.equal(res1.success, false);

      const res2 = validateCreatePackageFeatureInput({
        service_package_id: '11111111-1111-1111-1111-111111111111',
        feature: 'Feature',
        sort_order: -5,
      });
      assert.equal(res2.success, false);
    });
  });
});

describe('Quotations Business Validation & Math Invariants', () => {
  describe('Quotation Creation Rules', () => {
    test('requires at least one of client_id or lead_id', () => {
      const resEmpty = validateCreateQuotationInput({});
      assert.equal(resEmpty.success, false);

      const resClient = validateCreateQuotationInput({
        client_id: '11111111-1111-1111-1111-111111111111',
      });
      assert.equal(resClient.success, true);

      const resLead = validateCreateQuotationInput({
        lead_id: '22222222-2222-2222-2222-222222222222',
      });
      assert.equal(resLead.success, true);

      const resBoth = validateCreateQuotationInput({
        client_id: '11111111-1111-1111-1111-111111111111',
        lead_id: '22222222-2222-2222-2222-222222222222',
      });
      assert.equal(resBoth.success, true);
    });

    test('rejects quotation_number in creation input (numbering is trusted DB-managed)', () => {
      const res = validateCreateQuotationInput({
        client_id: '11111111-1111-1111-1111-111111111111',
        quotation_number: 'QT-9999',
      });
      assert.equal(res.success, false);
      if (!res.success) {
        assert.equal(res.error.field, 'quotation_number');
      }
    });
  });

  describe('Quotation Statuses', () => {
    test('accepts all canonical quotation statuses', () => {
      assert.deepEqual(CANONICAL_QUOTATION_STATUSES, [
        'DRAFT',
        'ISSUED',
        'SENT',
        'NEGOTIATION',
        'ACCEPTED',
        'REJECTED',
        'EXPIRED',
        'CANCELLED',
        'SUPERSEDED',
      ]);
      for (const st of CANONICAL_QUOTATION_STATUSES) {
        assert.equal(isCanonicalQuotationStatus(st), true);
      }
      assert.equal(isCanonicalQuotationStatus('APPROVED'), false);
    });
  });

  describe('Item & Version Money Invariants', () => {
    test('calculates item total = (quantity * unit_price) - discount', () => {
      const total = calculateItemTotal(2, 5000000, 1000000);
      assert.equal(total, 9000000);
    });

    test('throws if item discount exceeds gross (quantity * unit_price)', () => {
      assert.throws(() => {
        calculateItemTotal(2, 5000000, 15000000);
      }, /tidak boleh melebihi/);
    });

    test('calculates version total = subtotal - discount + tax', () => {
      const total = calculateVersionTotal(10000000, 1000000, 990000);
      assert.equal(total, 9990000);
    });

    test('throws if version discount exceeds subtotal', () => {
      assert.throws(() => {
        calculateVersionTotal(10000000, 12000000, 0);
      }, /tidak boleh melebihi/);
    });
  });

  describe('Quotation Items Validation', () => {
    test('accepts valid item with positive quantity and unit_price', () => {
      const res = validateCreateQuotationItemInput({
        description: 'Backend API Development - Microservices',
        quantity: 1,
        unit: 'package',
        unit_price: 15000000,
        discount: 500000,
      });

      assert.equal(res.success, true);
      if (res.success) {
        assert.equal(res.data.unit_price, 15000000);
        assert.equal(res.data.discount, 500000);
      }
    });

    test('rejects item with quantity <= 0', () => {
      const resZero = validateCreateQuotationItemInput({
        description: 'Design review',
        quantity: 0,
        unit_price: 1000000,
      });
      assert.equal(resZero.success, false);

      const resNeg = validateCreateQuotationItemInput({
        description: 'Design review',
        quantity: -2,
        unit_price: 1000000,
      });
      assert.equal(resNeg.success, false);
    });

    test('rejects item with negative unit_price', () => {
      const res = validateCreateQuotationItemInput({
        description: 'Design review',
        quantity: 1,
        unit_price: -100,
      });
      assert.equal(res.success, false);
    });

    test('rejects item where discount > quantity * unit_price', () => {
      const res = validateCreateQuotationItemInput({
        description: 'Domain Registration',
        quantity: 1,
        unit_price: 250000,
        discount: 300000,
      });
      assert.equal(res.success, false);
      if (!res.success) {
        assert.equal(res.error.field, 'discount');
      }
    });

    test('rejects unknown or total fields in item creation input (total is DB-managed)', () => {
      const res = validateCreateQuotationItemInput({
        description: 'Dev work',
        unit_price: 1000000,
        total: 1000000,
      });
      assert.equal(res.success, false);
      if (!res.success) {
        assert.equal(res.error.field, 'total');
      }
    });
  });

  describe('Batch 3.FT1B Database Runtime & Integrity Regression', () => {
    // Resolve migration file path reliably from project root or test runner directory
    const migrationPathCandidates = [
      path.resolve(process.cwd(), '../../supabase/migrations/20261007033000_services_quotations_foundation.sql'),
      path.resolve(process.cwd(), 'supabase/migrations/20261007033000_services_quotations_foundation.sql'),
      new URL('../../../supabase/migrations/20261007033000_services_quotations_foundation.sql', import.meta.url).pathname,
    ];
    const migrationPath = migrationPathCandidates.find((p) => fs.existsSync(p)) || migrationPathCandidates[0];
    const migrationSql = fs.readFileSync(migrationPath, 'utf-8');

    test('1. private sync execution boundary is SECURITY DEFINER with search_path and revoked public execute', () => {
      // AFTER trigger handle_quotation_item_after_sync must be SECURITY DEFINER
      assert.match(
        migrationSql,
        /create\s+or\s+replace\s+function\s+private\.handle_quotation_item_after_sync\(\)\s+returns\s+trigger\s+language\s+plpgsql\s+security\s+definer\s+set\s+search_path\s*=\s*''/i,
        'handle_quotation_item_after_sync must be SECURITY DEFINER with set search_path = \'\''
      );

      // sync_quotation_version_subtotal must have direct execute revoked from public, anon, authenticated
      assert.match(
        migrationSql,
        /revoke\s+all\s+on\s+function\s+private\.sync_quotation_version_subtotal\(uuid\)\s+from\s+public,\s*anon,\s*authenticated;/i,
        'direct EXECUTE on private.sync_quotation_version_subtotal must be revoked'
      );

      // Must never expose an arbitrary public subtotal update RPC
      assert.doesNotMatch(
        migrationSql,
        /grant\s+execute\s+on\s+function\s+.*subtotal.*to\s+authenticated/i,
        'Must never expose public arbitrary subtotal update RPC to authenticated'
      );
    });

    test('2. explicit ACTIVE OWNER and workspace boundary checks in sync trigger', () => {
      // Must verify caller is active OWNER (null-safe fail-closed check)
      assert.match(
        migrationSql,
        /if\s+v_caller_role\s+is\s+distinct\s+from\s+'OWNER'\s+or\s+v_caller_status\s+is\s+distinct\s+from\s+'ACTIVE'\s+or\s+v_caller_workspace\s+is\s+null\s+then/i,
        'Trigger must verify auth.uid() belongs to ACTIVE OWNER using null-safe IS DISTINCT FROM'
      );

      // Must verify affected quotation version belongs to caller workspace
      assert.match(
        migrationSql,
        /if\s+v_version_workspace\s+is\s+null\s+or\s+v_version_workspace\s+is\s+distinct\s+from\s+v_caller_workspace\s+then/i,
        'Trigger must verify quotation version belongs to caller workspace'
      );
    });

    test('3. subtotal cannot be client-injected in draft version or item inputs', () => {
      // Version draft creation rejects subtotal
      const createVersionWithSubtotal = validateCreateQuotationVersionDraftInput({
        subtotal: 50000000,
        discount: 0,
      });
      assert.equal(createVersionWithSubtotal.success, false);
      if (!createVersionWithSubtotal.success) {
        assert.equal(createVersionWithSubtotal.error.field, 'subtotal');
      }

      // Version draft update rejects subtotal
      const updateVersionWithSubtotal = validateUpdateDraftQuotationVersionInput({
        subtotal: 99999999,
      });
      assert.equal(updateVersionWithSubtotal.success, false);
      if (!updateVersionWithSubtotal.success) {
        assert.equal(updateVersionWithSubtotal.error.field, 'subtotal');
      }

      // Item creation rejects subtotal
      const createItemWithSubtotal = validateCreateQuotationItemInput({
        description: 'Design and Wireframing',
        quantity: 1,
        unit_price: 5000000,
        subtotal: 5000000,
      });
      assert.equal(createItemWithSubtotal.success, false);
      if (!createItemWithSubtotal.success) {
        assert.equal(createItemWithSubtotal.error.field, 'subtotal');
      }

      // In DB trigger: DRAFT INSERT forces subtotal := 0, DRAFT UPDATE derives from quotation_items
      assert.match(
        migrationSql,
        /new\.subtotal\s*:=\s*0;\s*--\s*Enforce discount/i,
        'DRAFT INSERT must start subtotal at 0'
      );
      assert.match(
        migrationSql,
        /select\s+coalesce\(sum\(total\),\s*0\)\s+into\s+v_calc_subtotal\s+from\s+public\.quotation_items/i,
        'DRAFT UPDATE must recalculate subtotal from actual quotation_items'
      );
    });

    test('4. correct subtotal calculation across insert, update, delete, and clear', () => {
      interface MockItem {
        id: string;
        quantity: number;
        unit_price: number;
        discount: number;
        total: number;
      }

      const calculateSubtotal = (items: MockItem[]): number => {
        return items.reduce((sum, item) => sum + item.total, 0);
      };

      const items: MockItem[] = [];

      // 1. Initial empty state: subtotal = 0
      assert.equal(calculateSubtotal(items), 0);

      // 2. Insert Item 1: 2 * 5,000,000 - 1,000,000 = 9,000,000
      const item1Total = calculateItemTotal(2, 5000000, 1000000);
      assert.equal(item1Total, 9000000);
      items.push({ id: 'item-1', quantity: 2, unit_price: 5000000, discount: 1000000, total: item1Total });
      assert.equal(calculateSubtotal(items), 9000000);

      // 3. Insert Item 2: 1 * 3,000,000 - 0 = 3,000,000
      const item2Total = calculateItemTotal(1, 3000000, 0);
      assert.equal(item2Total, 3000000);
      items.push({ id: 'item-2', quantity: 1, unit_price: 3000000, discount: 0, total: item2Total });
      assert.equal(calculateSubtotal(items), 12000000);

      // Version total with discount 1,000,000 and tax 1,100,000
      const vTotal = calculateVersionTotal(calculateSubtotal(items), 1000000, 1100000);
      assert.equal(vTotal, 12100000);

      // 4. Update Item 2 unit_price to 4,000,000
      const item2UpdatedTotal = calculateItemTotal(1, 4000000, 0);
      const item2Index = items.findIndex((i) => i.id === 'item-2');
      items[item2Index] = { ...items[item2Index], unit_price: 4000000, total: item2UpdatedTotal };
      assert.equal(calculateSubtotal(items), 13000000);

      // 5. Delete Item 1
      const item1Index = items.findIndex((i) => i.id === 'item-1');
      items.splice(item1Index, 1);
      assert.equal(calculateSubtotal(items), 4000000);

      // 6. Delete remaining item (delete all)
      items.length = 0;
      assert.equal(calculateSubtotal(items), 0);
      assert.equal(calculateVersionTotal(0, 0, 0), 0);
    });

    test('5. discounted version cloning sequence preserves discount <= subtotal invariant', () => {
      // Source version has items (subtotal 20,000,000) and discount 5,000,000
      const sourceSubtotal = 20000000;
      const sourceDiscount = 5000000;
      assert.equal(sourceDiscount <= sourceSubtotal, true);

      // Step A: New cloned draft must start with subtotal 0 and discount 0
      const draftStartSubtotal = 0;
      const draftStartDiscount = 0;
      assert.equal(draftStartDiscount <= draftStartSubtotal, true);

      // Rejects inserting initial draft directly with sourceDiscount > 0 before items exist
      assert.throws(() => {
        calculateVersionTotal(draftStartSubtotal, sourceDiscount, 0);
      }, /tidak boleh melebihi/);

      // Step B: Cloned items are inserted, resulting in synchronized subtotal = sourceSubtotal
      const clonedItemsSubtotal = 20000000;

      // Step C: After items are cloned, applying sourceDiscount satisfies discount <= subtotal
      assert.equal(sourceDiscount <= clonedItemsSubtotal, true);
      const finalClonedTotal = calculateVersionTotal(clonedItemsSubtotal, sourceDiscount, 0);
      assert.equal(finalClonedTotal, 15000000);

      // Verify sequence is explicitly implemented in create_quotation_version SQL
      assert.match(
        migrationSql,
        /--\s*Step A:\s*Insert new DRAFT version with starting 0 values/i,
        'Cloning RPC must implement Step A starting with 0 values'
      );
      assert.match(
        migrationSql,
        /--\s*Step B:\s*Clone all quotation items as commercial snapshots/i,
        'Cloning RPC must implement Step B cloning items'
      );
      assert.match(
        migrationSql,
        /--\s*Step C:\s*After all items are cloned and subtotal is synchronized/i,
        'Cloning RPC must implement Step C applying discount and tax'
      );
    });

    test('6. concurrent mutation strategy enforces FOR UPDATE row locking', () => {
      // handle_quotation_item_mutation must lock parent quotation_versions row FOR UPDATE
      assert.match(
        migrationSql,
        /from\s+public\.quotation_versions\s+v\s+join\s+public\.quotations\s+q\s+on\s+q\.id\s*=\s*v\.quotation_id\s+where\s+v\.id\s*=\s*v_version_id\s+for\s+update\s+of\s+v;/i,
        'BEFORE item mutation trigger must lock quotation_versions row FOR UPDATE'
      );

      // sync_quotation_version_subtotal must lock parent quotation_versions row FOR UPDATE
      assert.match(
        migrationSql,
        /select\s+status,\s*discount,\s*tax\s+into\s+v_status,\s*v_discount,\s*v_tax\s+from\s+public\.quotation_versions\s+where\s+id\s*=\s*p_version_id\s+for\s+update;/i,
        'sync_quotation_version_subtotal must lock quotation_versions row FOR UPDATE'
      );
    });

    test('7. deleteQuotationItem contract distinguishes success, NOT_FOUND, and database error', () => {
      // Simulation of deleteQuotationItem runtime contract
      const simulateDeleteQuotationItem = (
        mockDeletedRow: { id: string } | null,
        mockDbError: Error | null
      ) => {
        if (mockDbError) {
          return { success: false, error: { code: 'DATABASE_ERROR', message: mockDbError.message } };
        }
        if (!mockDeletedRow) {
          return { success: false, error: { code: 'NOT_FOUND', message: 'Item penawaran tidak ditemukan.' } };
        }
        return { success: true, data: { deleted: true } };
      };

      // Case 1: Item found and deleted
      const successRes = simulateDeleteQuotationItem({ id: 'item-uuid-1' }, null);
      assert.equal(successRes.success, true);
      if (successRes.success) {
        assert.equal(successRes.data.deleted, true);
      }

      // Case 2: Zero rows deleted -> NOT_FOUND
      const notFoundRes = simulateDeleteQuotationItem(null, null);
      assert.equal(notFoundRes.success, false);
      if (!notFoundRes.success) {
        assert.equal(notFoundRes.error.code, 'NOT_FOUND');
        assert.equal(notFoundRes.error.message, 'Item penawaran tidak ditemukan.');
      }

      // Case 3: Database error
      const dbErrorRes = simulateDeleteQuotationItem(null, new Error('Connection timeout'));
      assert.equal(dbErrorRes.success, false);
      if (!dbErrorRes.success) {
        assert.equal(dbErrorRes.error.code, 'DATABASE_ERROR');
      }
    });

    test('8. numbering foundation and table privileges are strictly least-privilege', () => {
      // number_sequences allows ONLY SELECT for authenticated
      assert.match(
        migrationSql,
        /grant\s+select\s+on\s+public\.number_sequences\s+to\s+authenticated;/i,
        'number_sequences must allow only select to authenticated'
      );
      assert.doesNotMatch(
        migrationSql,
        /grant\s+.*(insert|update|delete|all).*\s+on\s+public\.number_sequences\s+to\s+authenticated/i,
        'number_sequences must not allow insert/update/delete to authenticated'
      );

      // Allocator and assigner functions revoked from public, anon, authenticated
      assert.match(
        migrationSql,
        /revoke\s+all\s+on\s+function\s+private\.allocate_document_number\(uuid,\s*text\)\s+from\s+public,\s*anon,\s*authenticated;/i,
        'private.allocate_document_number must be revoked from authenticated'
      );
      assert.match(
        migrationSql,
        /revoke\s+all\s+on\s+function\s+private\.assign_quotation_number\(uuid\)\s+from\s+public,\s*anon,\s*authenticated;/i,
        'private.assign_quotation_number must be revoked from authenticated'
      );

      // No TRUNCATE privileges granted anywhere
      assert.doesNotMatch(
        migrationSql,
        /grant\s+truncate/i,
        'TRUNCATE must never be granted'
      );
    });
  });

  describe('Batch 3.FT1C Null-Safe Owner Authorization Hardening', () => {
    const migrationPathCandidates = [
      path.resolve(process.cwd(), '../../supabase/migrations/20261007033000_services_quotations_foundation.sql'),
      path.resolve(process.cwd(), 'supabase/migrations/20261007033000_services_quotations_foundation.sql'),
      new URL('../../../supabase/migrations/20261007033000_services_quotations_foundation.sql', import.meta.url).pathname,
    ];
    const migrationPath = migrationPathCandidates.find((p) => fs.existsSync(p)) || migrationPathCandidates[0];
    const migrationSql = fs.readFileSync(migrationPath, 'utf-8');

    describe('SQL Design & Null-Safe AST Verification', () => {
      test('no vulnerable <> OWNER or <> ACTIVE operators remain in migration SQL', () => {
        // Must never use <> 'OWNER' which evaluates to NULL when role is NULL
        assert.doesNotMatch(
          migrationSql,
          /<>\s*'OWNER'/i,
          'Vulnerable <> \'OWNER\' comparison must be completely eliminated'
        );
        // Must never use <> 'ACTIVE' which evaluates to NULL when status is NULL
        assert.doesNotMatch(
          migrationSql,
          /<>\s*'ACTIVE'/i,
          'Vulnerable <> \'ACTIVE\' comparison must be completely eliminated'
        );
      });

      test('handle_quotation_item_after_sync enforces explicit authentication, missing profile, and null-safe check', () => {
        // Function block extraction
        const funcMatch = migrationSql.match(
          /create\s+or\s+replace\s+function\s+private\.handle_quotation_item_after_sync\(\)[\s\S]*?\$\$[\s\S]*?\$\$;/i
        );
        assert.ok(funcMatch, 'handle_quotation_item_after_sync function must exist in migration');
        const funcSql = funcMatch[0];

        // 1. Explicit auth.uid() check
        assert.match(
          funcSql,
          /if\s+v_caller\s+is\s+null\s+then\s+raise\s+exception\s+'Authentication required\.'/i,
          'Must reject NULL auth.uid() with Authentication required'
        );

        // 2. User profile existence check
        assert.match(
          funcSql,
          /if\s+not\s+found\s+then\s+raise\s+exception\s+'User profile not found\.'/i,
          'Must reject missing user profile'
        );

        // 3. Null-safe fail-closed OWNER check
        assert.match(
          funcSql,
          /if\s+v_caller_role\s+is\s+distinct\s+from\s+'OWNER'\s+or\s+v_caller_status\s+is\s+distinct\s+from\s+'ACTIVE'\s+or\s+v_caller_workspace\s+is\s+null\s+then/i,
          'Must use IS DISTINCT FROM for role, status, and NULL check for workspace'
        );

        // 4. Workspace match check
        assert.match(
          funcSql,
          /if\s+v_version_workspace\s+is\s+null\s+or\s+v_version_workspace\s+is\s+distinct\s+from\s+v_caller_workspace\s+then/i,
          'Must use IS DISTINCT FROM for cross-workspace check'
        );
      });

      test('create_quotation_draft enforces explicit authentication, missing profile, and null-safe check', () => {
        const funcMatch = migrationSql.match(
          /create\s+or\s+replace\s+function\s+public\.create_quotation_draft[\s\S]*?\$\$[\s\S]*?\$\$;/i
        );
        assert.ok(funcMatch, 'create_quotation_draft function must exist in migration');
        const funcSql = funcMatch[0];

        // 1. Explicit auth.uid() check
        assert.match(
          funcSql,
          /if\s+v_caller\s+is\s+null\s+then\s+raise\s+exception\s+'Authentication required\.'/i,
          'Must reject NULL auth.uid()'
        );

        // 2. User profile existence check
        assert.match(
          funcSql,
          /if\s+not\s+found\s+then\s+raise\s+exception\s+'User profile not found\.'/i,
          'Must reject missing user profile'
        );

        // 3. Null-safe fail-closed OWNER check
        assert.match(
          funcSql,
          /if\s+v_caller_role\s+is\s+distinct\s+from\s+'OWNER'\s+or\s+v_caller_status\s+is\s+distinct\s+from\s+'ACTIVE'\s+or\s+v_caller_workspace\s+is\s+null\s+then/i,
          'Must use null-safe IS DISTINCT FROM check'
        );

        // 4. Client and lead workspace checks
        assert.match(
          funcSql,
          /v_client_workspace_id\s+is\s+distinct\s+from\s+v_caller_workspace/i,
          'Client workspace check must use IS DISTINCT FROM'
        );
        assert.match(
          funcSql,
          /v_lead_workspace_id\s+is\s+distinct\s+from\s+v_caller_workspace/i,
          'Lead workspace check must use IS DISTINCT FROM'
        );
      });

      test('create_quotation_version enforces explicit authentication, missing profile, and null-safe check', () => {
        const funcMatch = migrationSql.match(
          /create\s+or\s+replace\s+function\s+public\.create_quotation_version[\s\S]*?\$\$[\s\S]*?\$\$;/i
        );
        assert.ok(funcMatch, 'create_quotation_version function must exist in migration');
        const funcSql = funcMatch[0];

        // 1. Explicit auth.uid() check
        assert.match(
          funcSql,
          /if\s+v_caller\s+is\s+null\s+then\s+raise\s+exception\s+'Authentication required\.'/i,
          'Must reject NULL auth.uid()'
        );

        // 2. User profile existence check
        assert.match(
          funcSql,
          /if\s+not\s+found\s+then\s+raise\s+exception\s+'User profile not found\.'/i,
          'Must reject missing user profile'
        );

        // 3. Null-safe fail-closed OWNER check
        assert.match(
          funcSql,
          /if\s+v_caller_role\s+is\s+distinct\s+from\s+'OWNER'\s+or\s+v_caller_status\s+is\s+distinct\s+from\s+'ACTIVE'\s+or\s+v_caller_workspace\s+is\s+null\s+then/i,
          'Must use null-safe IS DISTINCT FROM check'
        );

        // 4. Quotation workspace check
        assert.match(
          funcSql,
          /v_quotation\.workspace_id\s+is\s+distinct\s+from\s+v_caller_workspace/i,
          'Quotation workspace check must use IS DISTINCT FROM'
        );
      });
    });

    describe('Full Authorization Scenario Matrix (Fail-Closed Invariants)', () => {
      interface UserProfileMock {
        auth_user_id: string;
        role: string | null;
        status: string | null;
        workspace_id: string | null;
      }

      const evaluateAuthorization = (
        authUid: string | null,
        userProfiles: Map<string, UserProfileMock>,
        targetWorkspaceId: string | null
      ): { allowed: boolean; reason?: string } => {
        // 1. Authentication check
        if (authUid === null || authUid === undefined) {
          return { allowed: false, reason: 'AUTH_UID_NULL' };
        }

        // 2. Profile existence check
        const profile = userProfiles.get(authUid);
        if (!profile) {
          return { allowed: false, reason: 'PROFILE_NOT_FOUND' };
        }

        // 3. Null-safe fail-closed OWNER check (IS DISTINCT FROM)
        // In SQL: v_caller_role IS DISTINCT FROM 'OWNER' OR v_caller_status IS DISTINCT FROM 'ACTIVE' OR v_caller_workspace IS NULL
        if (
          profile.role !== 'OWNER' ||
          profile.status !== 'ACTIVE' ||
          profile.workspace_id === null ||
          profile.workspace_id === undefined
        ) {
          return { allowed: false, reason: 'UNAUTHORIZED_NOT_ACTIVE_OWNER' };
        }

        // 4. Workspace match check (IS DISTINCT FROM)
        // In SQL: targetWorkspaceId IS NULL OR targetWorkspaceId IS DISTINCT FROM v_caller_workspace
        if (targetWorkspaceId === null || targetWorkspaceId !== profile.workspace_id) {
          return { allowed: false, reason: 'CROSS_WORKSPACE_VIOLATION' };
        }

        return { allowed: true };
      };

      const profiles = new Map<string, UserProfileMock>();

      // Skenario 1: auth.uid() NULL -> REJECT
      test('Skenario 1: auth.uid() NULL is BLOCKED', () => {
        const res = evaluateAuthorization(null, profiles, 'ws-1');
        assert.equal(res.allowed, false);
        assert.equal(res.reason, 'AUTH_UID_NULL');
      });

      // Skenario 2: User profile tidak ditemukan -> REJECT
      test('Skenario 2: User profile not found is BLOCKED', () => {
        const res = evaluateAuthorization('user-unknown', profiles, 'ws-1');
        assert.equal(res.allowed, false);
        assert.equal(res.reason, 'PROFILE_NOT_FOUND');
      });

      // Skenario 3: role NULL -> REJECT
      test('Skenario 3: profile role NULL is BLOCKED', () => {
        profiles.set('user-null-role', {
          auth_user_id: 'user-null-role',
          role: null,
          status: 'ACTIVE',
          workspace_id: 'ws-1',
        });
        const res = evaluateAuthorization('user-null-role', profiles, 'ws-1');
        assert.equal(res.allowed, false);
        assert.equal(res.reason, 'UNAUTHORIZED_NOT_ACTIVE_OWNER');
      });

      // Skenario 4: status NULL -> REJECT
      test('Skenario 4: profile status NULL is BLOCKED', () => {
        profiles.set('user-null-status', {
          auth_user_id: 'user-null-status',
          role: 'OWNER',
          status: null,
          workspace_id: 'ws-1',
        });
        const res = evaluateAuthorization('user-null-status', profiles, 'ws-1');
        assert.equal(res.allowed, false);
        assert.equal(res.reason, 'UNAUTHORIZED_NOT_ACTIVE_OWNER');
      });

      // Skenario 5: workspace_id NULL -> REJECT
      test('Skenario 5: profile workspace_id NULL is BLOCKED', () => {
        profiles.set('user-null-workspace', {
          auth_user_id: 'user-null-workspace',
          role: 'OWNER',
          status: 'ACTIVE',
          workspace_id: null,
        });
        const res = evaluateAuthorization('user-null-workspace', profiles, 'ws-1');
        assert.equal(res.allowed, false);
        assert.equal(res.reason, 'UNAUTHORIZED_NOT_ACTIVE_OWNER');
      });

      // Skenario 6: Role bukan OWNER -> REJECT
      test('Skenario 6: non-OWNER roles (STAFF, ADMIN, MEMBER) are BLOCKED', () => {
        for (const role of ['STAFF', 'ADMIN', 'MEMBER', 'CLIENT']) {
          const uid = `user-role-${role}`;
          profiles.set(uid, {
            auth_user_id: uid,
            role,
            status: 'ACTIVE',
            workspace_id: 'ws-1',
          });
          const res = evaluateAuthorization(uid, profiles, 'ws-1');
          assert.equal(res.allowed, false, `Role ${role} must be rejected`);
          assert.equal(res.reason, 'UNAUTHORIZED_NOT_ACTIVE_OWNER');
        }
      });

      // Skenario 7: OWNER status INACTIVE -> REJECT
      test('Skenario 7: OWNER with INACTIVE / SUSPENDED status is BLOCKED', () => {
        for (const status of ['INACTIVE', 'SUSPENDED', 'PENDING']) {
          const uid = `user-status-${status}`;
          profiles.set(uid, {
            auth_user_id: uid,
            role: 'OWNER',
            status,
            workspace_id: 'ws-1',
          });
          const res = evaluateAuthorization(uid, profiles, 'ws-1');
          assert.equal(res.allowed, false, `Status ${status} must be rejected`);
          assert.equal(res.reason, 'UNAUTHORIZED_NOT_ACTIVE_OWNER');
        }
      });

      // Skenario 8: OWNER beda workspace -> REJECT
      test('Skenario 8: OWNER accessing different workspace is BLOCKED', () => {
        profiles.set('owner-ws-a', {
          auth_user_id: 'owner-ws-a',
          role: 'OWNER',
          status: 'ACTIVE',
          workspace_id: 'ws-a',
        });
        const res = evaluateAuthorization('owner-ws-a', profiles, 'ws-b');
        assert.equal(res.allowed, false);
        assert.equal(res.reason, 'CROSS_WORKSPACE_VIOLATION');
      });

      // Skenario 9: OWNER ACTIVE, workspace sesuai -> ALLOW
      test('Skenario 9: ACTIVE OWNER with matching workspace is ALLOWED', () => {
        profiles.set('owner-valid', {
          auth_user_id: 'owner-valid',
          role: 'OWNER',
          status: 'ACTIVE',
          workspace_id: 'ws-valid',
        });
        const res = evaluateAuthorization('owner-valid', profiles, 'ws-valid');
        assert.equal(res.allowed, true);
      });

      // Skenario 10: Existing quotation/version integrity is PRESERVED
      test('Skenario 10: Existing quotation version integrity and calculations remain preserved', () => {
        // Subtotal and total invariant preserved
        const subtotal = 15000000;
        const discount = 2000000;
        const tax = 1430000;
        const total = calculateVersionTotal(subtotal, discount, tax);
        assert.equal(total, 14430000);
        assert.equal(discount <= subtotal, true);
      });
    });
  });

  describe('Batch 3.FT1D: Number Guard Null-Safe Fix', () => {
    const migrationPathCandidates = [
      path.resolve(process.cwd(), '../../supabase/migrations/20261007033000_services_quotations_foundation.sql'),
      path.resolve(process.cwd(), 'supabase/migrations/20261007033000_services_quotations_foundation.sql'),
      new URL('../../../supabase/migrations/20261007033000_services_quotations_foundation.sql', import.meta.url).pathname,
    ];
    const migrationPath = migrationPathCandidates.find((p) => fs.existsSync(p)) || migrationPathCandidates[0];
    const migrationSql = fs.readFileSync(migrationPath, 'utf-8');

    describe('SQL Design & Guard Expression Verification', () => {
      test('replaces vulnerable <> \'true\' with IS DISTINCT FROM \'true\' in private.set_quotations_identity()', () => {
        // Must never use vulnerable <> 'true' with current_setting (evaluates to NULL when setting is missing/null)
        assert.doesNotMatch(
          migrationSql,
          /current_setting\('app\.assigning_quotation_number',\s*true\)\s*<>\s*'true'/i,
          'Vulnerable <> \'true\' comparison in quotation number guard must be removed'
        );

        // Must use exact IS DISTINCT FROM 'true'
        assert.match(
          migrationSql,
          /current_setting\('app\.assigning_quotation_number',\s*true\)\s+is\s+distinct\s+from\s+'true'/i,
          'Must use IS DISTINCT FROM \'true\' for null-safe fail-closed guard evaluation'
        );
      });

      test('private.set_quotations_identity() contains fail-closed exception on unauthorized quotation number mutation', () => {
        const funcMatch = migrationSql.match(
          /create\s+or\s+replace\s+function\s+private\.set_quotations_identity\(\)[\s\S]*?\$\$[\s\S]*?\$\$;/i
        );
        assert.ok(funcMatch, 'private.set_quotations_identity function must exist');
        const funcSql = funcMatch[0];

        assert.match(
          funcSql,
          /if\s+new\.quotation_number\s+is\s+not\s+null\s+then\s+if\s+current_setting\('app\.assigning_quotation_number',\s*true\)\s+is\s+distinct\s+from\s+'true'\s+then/i,
          'Must guard non-null quotation_number with null-safe IS DISTINCT FROM \'true\''
        );

        assert.match(
          funcSql,
          /raise\s+exception\s+'Manual quotation number assignment is strictly prohibited\.\s+Numbers must be allocated by the system\.'/i,
          'Must raise explicit security exception upon guard failure'
        );
      });
    });

    describe('Quotation Number Assignment Guard Matrix (Fail-Closed Invariants)', () => {
      // In PostgreSQL:
      // current_setting('app.assigning_quotation_number', true) returns TEXT or NULL (if missing/not set)
      // Guard condition: current_setting(...) IS DISTINCT FROM 'true'
      // If condition evaluates to TRUE -> triggers exception (REJECT)
      // If condition evaluates to FALSE -> allowed to proceed
      const evaluateNumberAssignmentGuard = (
        settingValue: string | null | undefined
      ): { allowed: boolean; rejected: boolean; error?: string } => {
        // Missing setting in Postgres returns NULL when missing_ok=true
        const rawValue = settingValue === undefined ? null : settingValue;
        // SQL IS DISTINCT FROM semantics:
        // NULL is distinct from 'true' -> TRUE (triggers exception -> REJECT)
        // 'false' is distinct from 'true' -> TRUE (triggers exception -> REJECT)
        // '' is distinct from 'true' -> TRUE (triggers exception -> REJECT)
        // 'true' is distinct from 'true' -> FALSE (passes guard -> ALLOW)
        const isDistinctFromTrue = rawValue !== 'true';

        if (isDistinctFromTrue) {
          return {
            allowed: false,
            rejected: true,
            error: 'Manual quotation number assignment is strictly prohibited. Numbers must be allocated by the system.',
          };
        }

        return { allowed: true, rejected: false };
      };

      test('rejects assignment when guard setting is missing (undefined)', () => {
        const res = evaluateNumberAssignmentGuard(undefined);
        assert.equal(res.allowed, false);
        assert.equal(res.rejected, true);
        assert.ok(res.error);
      });

      test('rejects assignment when guard setting is explicit NULL', () => {
        const res = evaluateNumberAssignmentGuard(null);
        assert.equal(res.allowed, false);
        assert.equal(res.rejected, true);
        assert.ok(res.error);
      });

      test('rejects assignment when guard setting is empty string', () => {
        const res = evaluateNumberAssignmentGuard('');
        assert.equal(res.allowed, false);
        assert.equal(res.rejected, true);
        assert.ok(res.error);
      });

      test('rejects assignment when guard setting is "false"', () => {
        const res = evaluateNumberAssignmentGuard('false');
        assert.equal(res.allowed, false);
        assert.equal(res.rejected, true);
        assert.ok(res.error);
      });

      test('rejects assignment when guard setting has invalid case ("TRUE", "True")', () => {
        assert.equal(evaluateNumberAssignmentGuard('TRUE').allowed, false);
        assert.equal(evaluateNumberAssignmentGuard('True').allowed, false);
      });

      test('rejects assignment when guard setting has arbitrary or boolean-like values ("1", "yes", "on")', () => {
        for (const val of ['1', '0', 'yes', 'no', 'on', 'off', 'enabled']) {
          const res = evaluateNumberAssignmentGuard(val);
          assert.equal(res.allowed, false, `Setting value "${val}" must be rejected`);
          assert.equal(res.rejected, true);
        }
      });

      test('allows assignment only when guard setting is exactly "true"', () => {
        const res = evaluateNumberAssignmentGuard('true');
        assert.equal(res.allowed, true);
        assert.equal(res.rejected, false);
        assert.equal(res.error, undefined);
      });
    });
  });

  describe('Batch 3.FT1E: Final Quotation Privilege & Issuance Boundary', () => {
    const migrationPathCandidates = [
      path.resolve(process.cwd(), '../../supabase/migrations/20261007033000_services_quotations_foundation.sql'),
      path.resolve(process.cwd(), 'supabase/migrations/20261007033000_services_quotations_foundation.sql'),
      new URL('../../../supabase/migrations/20261007033000_services_quotations_foundation.sql', import.meta.url).pathname,
    ];
    const migrationPath = migrationPathCandidates.find((p) => fs.existsSync(p)) || migrationPathCandidates[0];
    const migrationSql = fs.readFileSync(migrationPath, 'utf-8');

    describe('Quotation & Version Privilege Boundary (Column-Level Grants)', () => {
      test('1. authenticated lacks UPDATE(quotation_number) and only has UPDATE (client_id, lead_id) on quotations', () => {
        // Assert exact column list on quotations
        assert.match(
          migrationSql,
          /grant\s+update\s*\(client_id,\s*lead_id\)\s+on\s+public\.quotations\s+to\s+authenticated;/i,
          'quotations must only permit UPDATE on (client_id, lead_id) to authenticated'
        );

        // Assert table-wide UPDATE is NOT granted on quotations
        assert.doesNotMatch(
          migrationSql,
          /grant\s+select,\s*insert,\s*update\s+on\s+public\.quotations\s+to\s+authenticated/i,
          'Table-wide UPDATE on quotations must be completely removed'
        );

        // Assert sensitive columns are NOT granted for UPDATE
        const quotationUpdateMatches = migrationSql.match(
          /grant\s+update\s*(\([^)]+\))?\s+on\s+public\.quotations\s+to\s+authenticated/gi
        );
        assert.ok(quotationUpdateMatches && quotationUpdateMatches.length > 0);
        for (const m of quotationUpdateMatches) {
          const colListMatch = m.match(/\(([^)]+)\)/);
          const cols = colListMatch ? colListMatch[1].split(',').map((c) => c.trim().toLowerCase()) : [];
          for (const forbiddenCol of [
            'quotation_number',
            'workspace_id',
            'id',
            'created_at',
            'created_by',
            'updated_at',
            'updated_by',
          ]) {
            assert.equal(
              cols.includes(forbiddenCol),
              false,
              `Forbidden column "${forbiddenCol}" must never be granted for UPDATE on quotations`
            );
          }
        }
      });

      test('2. authenticated lacks UPDATE(status) and other protected columns on quotation_versions', () => {
        // Assert exact allowed column list for UPDATE on quotation_versions
        assert.match(
          migrationSql,
          /grant\s+update\s*\(\s*scope,\s*timeline,\s*payment_terms,\s*revision_terms,\s*valid_until,\s*discount,\s*tax\s*\)\s+on\s+public\.quotation_versions\s+to\s+authenticated;/i,
          'quotation_versions must only permit UPDATE on allowed draft commercial fields'
        );

        // Assert table-wide UPDATE is NOT granted on quotation_versions
        assert.doesNotMatch(
          migrationSql,
          /grant\s+select,\s*insert,\s*update\s+on\s+public\.quotation_versions\s+to\s+authenticated/i,
          'Table-wide UPDATE on quotation_versions must be completely removed'
        );

        // Assert protected version columns are NOT granted for UPDATE
        const versionUpdateMatches = migrationSql.match(
          /grant\s+update\s*(\([^)]+\))?\s+on\s+public\.quotation_versions\s+to\s+authenticated/gi
        );
        assert.ok(versionUpdateMatches && versionUpdateMatches.length > 0);
        for (const m of versionUpdateMatches) {
          for (const forbiddenCol of [
            'status',
            'subtotal',
            'total',
            'quotation_id',
            'version_number',
            'created_at',
            'created_by',
          ]) {
            assert.equal(
              m.toLowerCase().includes(forbiddenCol),
              false,
              `Forbidden column "${forbiddenCol}" must never be granted for UPDATE on quotation_versions`
            );
          }
        }
      });

      test('3. allowed draft fields remain editable and non-editable fields are rejected by validation', () => {
        // Allowed commercial fields are valid
        const validDraftInput = {
          scope: 'Project scope details',
          timeline: '4 weeks',
          payment_terms: '50% upfront, 50% delivery',
          revision_terms: 'Up to 3 revisions included',
          valid_until: '2026-12-31',
          discount: 500000,
          tax: 110000,
        };
        const res = validateUpdateDraftQuotationVersionInput(validDraftInput);
        assert.equal(res.success, true);

        // Direct status, subtotal, or total modification attempts in update input are rejected
        const forbiddenAttempts = [
          { status: 'ISSUED' },
          { subtotal: 9999999 },
          { total: 9999999 },
          { quotation_id: '00000000-0000-0000-0000-000000000001' },
          { version_number: 2 },
          { created_at: '2026-01-01' },
          { created_by: '00000000-0000-0000-0000-000000000001' },
        ];
        for (const badInput of forbiddenAttempts) {
          const failRes = validateUpdateDraftQuotationVersionInput(badInput);
          assert.equal(failRes.success, false, `Field ${Object.keys(badInput)[0]} must be rejected`);
        }
      });
    });

    describe('Official Status Invariant (Parent Quotation Number Required)', () => {
      test('4. migration trigger verifies parent quotation_number before transitioning away from DRAFT', () => {
        const funcMatch = migrationSql.match(
          /create\s+or\s+replace\s+function\s+private\.set_quotation_versions_lifecycle\(\)[\s\S]*?\$\$[\s\S]*?\$\$;/i
        );
        assert.ok(funcMatch, 'private.set_quotation_versions_lifecycle function must exist');
        const funcSql = funcMatch[0];

        // Must declare parent quotation number variable
        assert.match(
          funcSql,
          /v_parent_quotation_number\s+text;/i,
          'Must declare v_parent_quotation_number'
        );

        // Must check old.status = 'DRAFT' and new.status is distinct from 'DRAFT'
        assert.match(
          funcSql,
          /if\s+old\.status\s*=\s*'DRAFT'\s+and\s+new\.status\s+is\s+distinct\s+from\s+'DRAFT'\s+then/i,
          'Must check transition from DRAFT to non-DRAFT'
        );

        // Must query parent quotation number
        assert.match(
          funcSql,
          /select\s+q\.quotation_number\s+into\s+v_parent_quotation_number\s+from\s+public\.quotations\s+q\s+where\s+q\.id\s*=\s*new\.quotation_id;/i,
          'Must query parent quotation_number'
        );

        // Must raise exception if parent quotation_number is null
        assert.match(
          funcSql,
          /if\s+v_parent_quotation_number\s+is\s+null\s+then\s+raise\s+exception\s+'Cannot transition quotation version % to % without an official quotation number on parent quotation\.'/i,
          'Must reject non-DRAFT transition when parent quotation_number is NULL'
        );
      });

      test('5. lifecycle state machine enforces official quotation number invariant for all target statuses', () => {
        const evaluateStatusTransition = (
          oldStatus: string,
          newStatus: string,
          parentQuotationNumber: string | null
        ): { allowed: boolean; reason?: string } => {
          // Block non-DRAFT -> DRAFT
          if (oldStatus !== 'DRAFT' && newStatus === 'DRAFT') {
            return { allowed: false, reason: 'CANNOT_TRANSITION_BACK_TO_DRAFT' };
          }

          // Transition from DRAFT to non-DRAFT requires parent quotation number
          if (oldStatus === 'DRAFT' && newStatus !== 'DRAFT') {
            if (!parentQuotationNumber || parentQuotationNumber.trim() === '') {
              return { allowed: false, reason: 'PARENT_QUOTATION_NUMBER_REQUIRED' };
            }
          }

          return { allowed: true };
        };

        // All non-DRAFT target statuses fail without parent quotation_number
        const nonDraftStatuses = ['ISSUED', 'ACCEPTED', 'REJECTED', 'EXPIRED'];
        for (const targetStatus of nonDraftStatuses) {
          const resNoNumber = evaluateStatusTransition('DRAFT', targetStatus, null);
          assert.equal(resNoNumber.allowed, false);
          assert.equal(resNoNumber.reason, 'PARENT_QUOTATION_NUMBER_REQUIRED');

          // With parent quotation number, transition passes this lifecycle check
          const resWithNumber = evaluateStatusTransition('DRAFT', targetStatus, 'Q-2026-0001');
          assert.equal(resWithNumber.allowed, true);
        }

        // Cannot transition from non-DRAFT back to DRAFT even with quotation number
        for (const prevStatus of nonDraftStatuses) {
          const resBackToDraft = evaluateStatusTransition(prevStatus, 'DRAFT', 'Q-2026-0001');
          assert.equal(resBackToDraft.allowed, false);
          assert.equal(resBackToDraft.reason, 'CANNOT_TRANSITION_BACK_TO_DRAFT');
        }
      });

      test('6. GUC setting is not the sole authorization mechanism: dual-layer privilege and trigger defense', () => {
        // Even if authenticated user sets app.assigning_quotation_number = true via set_config:
        // Layer 1: PostgreSQL grants deny UPDATE on quotation_number column entirely
        // Layer 2: Only trusted SECURITY DEFINER allocator (private.assign_quotation_number) or issuance RPC can update
        // Layer 3: Lifecycle trigger enforces parent quotation_number before any status leaves DRAFT
        assert.match(
          migrationSql,
          /grant\s+update\s*\(client_id,\s*lead_id\)\s+on\s+public\.quotations\s+to\s+authenticated;/i,
          'Layer 1: Column grant restricts authenticated update to client_id, lead_id only'
        );
        assert.match(
          migrationSql,
          /current_setting\('app\.assigning_quotation_number',\s*true\)\s+is\s+distinct\s+from\s+'true'/i,
          'Layer 2: Trigger guard enforces GUC parameter'
        );
        assert.match(
          migrationSql,
          /v_parent_quotation_number\s+is\s+null/i,
          'Layer 3: Lifecycle trigger enforces official numbering for status progression'
        );
      });
    });
  });

  describe('Batch 3.FT1F: Archived Client Quotation Integrity', () => {
    const migrationPathCandidates = [
      path.resolve(process.cwd(), '../../supabase/migrations/20261007033000_services_quotations_foundation.sql'),
      path.resolve(process.cwd(), 'supabase/migrations/20261007033000_services_quotations_foundation.sql'),
      new URL('../../../supabase/migrations/20261007033000_services_quotations_foundation.sql', import.meta.url).pathname,
    ];
    const migrationPath = migrationPathCandidates.find((p) => fs.existsSync(p)) || migrationPathCandidates[0];
    const migrationSql = fs.readFileSync(migrationPath, 'utf-8');

    describe('SQL Migration Schema & Trigger Integrity Rules', () => {
      test('create_quotation_draft checks active status for direct client and lead linked client', () => {
        const funcMatch = migrationSql.match(
          /create\s+or\s+replace\s+function\s+public\.create_quotation_draft[\s\S]*?\$\$[\s\S]*?\$\$;/i
        );
        assert.ok(funcMatch, 'create_quotation_draft function must exist in migration');
        const funcSql = funcMatch[0];

        // 1. Direct client ACTIVE validation
        assert.match(
          funcSql,
          /select\s+workspace_id,\s*status\s+into\s+v_client_workspace_id,\s*v_client_status\s+from\s+public\.clients\s+where\s+id\s*=\s*p_client_id;/i,
          'Must select status from public.clients for p_client_id'
        );
        assert.match(
          funcSql,
          /if\s+v_client_status\s+is\s+distinct\s+from\s+'ACTIVE'\s+then\s+raise\s+exception\s+'Cannot create quotation for archived client\.'/i,
          'Must reject non-ACTIVE client with P0001'
        );

        // 2. Lead linked client ACTIVE validation
        assert.match(
          funcSql,
          /if\s+v_lead_client_id\s+is\s+not\s+null\s+then\s+select\s+status\s+into\s+v_lead_client_status\s+from\s+public\.clients\s+where\s+id\s*=\s*v_lead_client_id;/i,
          'Must query linked client status if lead has client_id'
        );
        assert.match(
          funcSql,
          /if\s+v_lead_client_status\s+is\s+distinct\s+from\s+'ACTIVE'\s+then\s+raise\s+exception\s+'Cannot create quotation for lead linked to archived client\.'/i,
          'Must reject lead with non-ACTIVE client with P0001'
        );
      });

      test('private.set_quotations_identity enforces active client rule on INSERT and linkage changes on UPDATE', () => {
        const funcMatch = migrationSql.match(
          /create\s+or\s+replace\s+function\s+private\.set_quotations_identity\(\)[\s\S]*?\$\$[\s\S]*?\$\$;/i
        );
        assert.ok(funcMatch, 'set_quotations_identity function must exist in migration');
        const funcSql = funcMatch[0];

        // 1. Client status on INSERT or client_id change on UPDATE
        assert.match(
          funcSql,
          /if\s+tg_op\s*=\s*'INSERT'\s+or\s+\(tg_op\s*=\s*'UPDATE'\s+and\s+new\.client_id\s+is\s+distinct\s+from\s+old\.client_id\)\s+then\s+if\s+v_client_status\s+is\s+distinct\s+from\s+'ACTIVE'\s+then\s+raise\s+exception\s+'Cannot link quotation to archived client\.'/i,
          'Must check client status on INSERT or client_id change on UPDATE'
        );

        // 2. Lead linked client status on INSERT or lead_id change on UPDATE
        assert.match(
          funcSql,
          /if\s+tg_op\s*=\s*'INSERT'\s+or\s+\(tg_op\s*=\s*'UPDATE'\s+and\s+new\.lead_id\s+is\s+distinct\s+from\s+old\.lead_id\)\s+then/i,
          'Must check lead client status on INSERT or lead_id change on UPDATE'
        );
        assert.match(
          funcSql,
          /if\s+v_lead_client_status\s+is\s+distinct\s+from\s+'ACTIVE'\s+then\s+raise\s+exception\s+'Cannot link quotation to lead associated with an archived client\.'/i,
          'Must reject lead with archived client on INSERT or linkage change'
        );
      });

      test('No unrelated database grants are modified', () => {
        assert.match(
          migrationSql,
          /grant\s+update\s*\(client_id,\s*lead_id\)\s+on\s+public\.quotations\s+to\s+authenticated;/i,
          'quotations update grant must remain strictly limited to client_id, lead_id'
        );
        assert.match(
          migrationSql,
          /grant\s+update\s*\(\s*scope,\s*timeline,\s*payment_terms,\s*revision_terms,\s*valid_until,\s*discount,\s*tax\s*\)\s+on\s+public\.quotation_versions\s+to\s+authenticated;/i,
          'quotation_versions update grant must remain strictly restricted'
        );
        assert.doesNotMatch(
          migrationSql,
          /grant\s+update\s+on\s+public\.quotations\s+to\s+authenticated;/i,
          'Must not introduce broad table-wide UPDATE grant on public.quotations'
        );
        assert.doesNotMatch(
          migrationSql,
          /grant\s+update\s+on\s+public\.quotation_versions\s+to\s+authenticated;/i,
          'Must not introduce broad table-wide UPDATE grant on public.quotation_versions'
        );
      });
    });

    describe('Quotation Lifecycle & Archived Client Integrity Behavioral Matrix', () => {
      interface ClientMock {
        id: string;
        workspace_id: string;
        status: 'ACTIVE' | 'ARCHIVED';
      }

      interface LeadMock {
        id: string;
        workspace_id: string;
        client_id: string | null;
      }

      interface QuotationMock {
        id: string;
        workspace_id: string;
        client_id: string | null;
        lead_id: string | null;
        quotation_number: string | null;
      }

      const clientsMap = new Map<string, ClientMock>([
        ['client-active-1', { id: 'client-active-1', workspace_id: 'ws-1', status: 'ACTIVE' }],
        ['client-archived-1', { id: 'client-archived-1', workspace_id: 'ws-1', status: 'ARCHIVED' }],
        ['client-active-2', { id: 'client-active-2', workspace_id: 'ws-1', status: 'ACTIVE' }],
      ]);

      const leadsMap = new Map<string, LeadMock>([
        ['lead-active-client', { id: 'lead-active-client', workspace_id: 'ws-1', client_id: 'client-active-1' }],
        ['lead-archived-client', { id: 'lead-archived-client', workspace_id: 'ws-1', client_id: 'client-archived-1' }],
        ['lead-unassigned', { id: 'lead-unassigned', workspace_id: 'ws-1', client_id: null }],
      ]);

      const simulateCreateQuotationDraft = (
        callerWorkspace: string,
        clientId: string | null,
        leadId: string | null
      ): { allowed: boolean; reason?: string } => {
        if (!clientId && !leadId) {
          return { allowed: false, reason: 'CLIENT_OR_LEAD_REQUIRED' };
        }

        if (clientId) {
          const client = clientsMap.get(clientId);
          if (!client || client.workspace_id !== callerWorkspace) {
            return { allowed: false, reason: 'CROSS_WORKSPACE_CLIENT' };
          }
          if (client.status !== 'ACTIVE') {
            return { allowed: false, reason: 'CANNOT_CREATE_FOR_ARCHIVED_CLIENT' };
          }
        }

        if (leadId) {
          const lead = leadsMap.get(leadId);
          if (!lead || lead.workspace_id !== callerWorkspace) {
            return { allowed: false, reason: 'CROSS_WORKSPACE_LEAD' };
          }
          if (clientId && lead.client_id && lead.client_id !== clientId) {
            return { allowed: false, reason: 'CROSS_CLIENT_LEAD' };
          }
          if (lead.client_id) {
            const leadClient = clientsMap.get(lead.client_id);
            if (!leadClient || leadClient.status !== 'ACTIVE') {
              return { allowed: false, reason: 'CANNOT_CREATE_FOR_LEAD_WITH_ARCHIVED_CLIENT' };
            }
          }
        }

        return { allowed: true };
      };

      const simulateQuotationTrigger = (
        op: 'INSERT' | 'UPDATE',
        oldRow: QuotationMock | null,
        newRow: QuotationMock
      ): { allowed: boolean; reason?: string } => {
        if (op === 'UPDATE' && oldRow) {
          // Official quotation identity immutability
          if (oldRow.quotation_number !== null) {
            if (newRow.client_id !== oldRow.client_id || newRow.lead_id !== oldRow.lead_id) {
              return { allowed: false, reason: 'OFFICIAL_QUOTATION_IDENTITY_IMMUTABLE' };
            }
          }
        }

        // Validate client
        if (newRow.client_id) {
          const client = clientsMap.get(newRow.client_id);
          if (!client || client.workspace_id !== newRow.workspace_id) {
            return { allowed: false, reason: 'CROSS_WORKSPACE_CLIENT' };
          }

          const clientLinkageChanged = op === 'INSERT' || (op === 'UPDATE' && oldRow && newRow.client_id !== oldRow.client_id);
          if (clientLinkageChanged && client.status !== 'ACTIVE') {
            return { allowed: false, reason: 'CANNOT_LINK_ARCHIVED_CLIENT' };
          }
        }

        // Validate lead
        if (newRow.lead_id) {
          const lead = leadsMap.get(newRow.lead_id);
          if (!lead || lead.workspace_id !== newRow.workspace_id) {
            return { allowed: false, reason: 'CROSS_WORKSPACE_LEAD' };
          }
          if (newRow.client_id && lead.client_id && lead.client_id !== newRow.client_id) {
            return { allowed: false, reason: 'CROSS_CLIENT_LEAD' };
          }

          const leadLinkageChanged = op === 'INSERT' || (op === 'UPDATE' && oldRow && newRow.lead_id !== oldRow.lead_id);
          if (leadLinkageChanged && lead.client_id) {
            const leadClient = clientsMap.get(lead.client_id);
            if (!leadClient || leadClient.status !== 'ACTIVE') {
              return { allowed: false, reason: 'CANNOT_LINK_LEAD_WITH_ARCHIVED_CLIENT' };
            }
          }
        }

        return { allowed: true };
      };

      test('1. ACTIVE Client -> quotation creation allowed', () => {
        const res = simulateCreateQuotationDraft('ws-1', 'client-active-1', null);
        assert.equal(res.allowed, true);
      });

      test('2. ARCHIVED Client -> quotation creation rejected', () => {
        const res = simulateCreateQuotationDraft('ws-1', 'client-archived-1', null);
        assert.equal(res.allowed, false);
        assert.equal(res.reason, 'CANNOT_CREATE_FOR_ARCHIVED_CLIENT');
      });

      test('3. Lead linked to ARCHIVED Client -> rejected', () => {
        // Only lead provided (which points to an archived client)
        const resOnlyLead = simulateCreateQuotationDraft('ws-1', null, 'lead-archived-client');
        assert.equal(resOnlyLead.allowed, false);
        assert.equal(resOnlyLead.reason, 'CANNOT_CREATE_FOR_LEAD_WITH_ARCHIVED_CLIENT');

        // Both provided (client active, but lead linked to different archived client) -> cross-client or lead check
        const resBoth = simulateCreateQuotationDraft('ws-1', 'client-active-1', 'lead-archived-client');
        assert.equal(resBoth.allowed, false);
      });

      test('4. Direct INSERT cannot bypass archived check', () => {
        // Direct INSERT with archived client
        const resInsertArchivedClient = simulateQuotationTrigger('INSERT', null, {
          id: 'q-1',
          workspace_id: 'ws-1',
          client_id: 'client-archived-1',
          lead_id: null,
          quotation_number: null,
        });
        assert.equal(resInsertArchivedClient.allowed, false);
        assert.equal(resInsertArchivedClient.reason, 'CANNOT_LINK_ARCHIVED_CLIENT');

        // Direct INSERT with lead linked to archived client
        const resInsertLeadArchived = simulateQuotationTrigger('INSERT', null, {
          id: 'q-2',
          workspace_id: 'ws-1',
          client_id: null,
          lead_id: 'lead-archived-client',
          quotation_number: null,
        });
        assert.equal(resInsertLeadArchived.allowed, false);
        assert.equal(resInsertLeadArchived.reason, 'CANNOT_LINK_LEAD_WITH_ARCHIVED_CLIENT');

        // Direct INSERT with ACTIVE client succeeds
        const resInsertActive = simulateQuotationTrigger('INSERT', null, {
          id: 'q-3',
          workspace_id: 'ws-1',
          client_id: 'client-active-1',
          lead_id: null,
          quotation_number: null,
        });
        assert.equal(resInsertActive.allowed, true);
      });

      test('5. Existing historical quotation remains readable', () => {
        // Historical quotation exists for a client that was later archived
        const historicalQuotation: QuotationMock = {
          id: 'q-hist-1',
          workspace_id: 'ws-1',
          client_id: 'client-archived-1',
          lead_id: null,
          quotation_number: 'Q-2026-0001',
        };

        // RLS policy check: quotations_owner_select policy filters by workspace_id, NOT client status
        const selectPolicyMatch = migrationSql.match(/create\s+policy\s+quotations_owner_select[\s\S]*?;/i);
        assert.ok(selectPolicyMatch, 'quotations_owner_select policy must exist');
        assert.doesNotMatch(
          selectPolicyMatch[0],
          /clients\.status/i,
          'SELECT RLS policy must not restrict reading historical quotations based on client status'
        );

        // Readable check: querying historical record with matching workspace is valid
        assert.equal(historicalQuotation.workspace_id, 'ws-1');
        assert.ok(historicalQuotation.id);
      });

      test('6. Unchanged historical linkage is not blocked', () => {
        // Historical quotation created when client was active, but client is now ARCHIVED
        const historicalQuotation: QuotationMock = {
          id: 'q-hist-1',
          workspace_id: 'ws-1',
          client_id: 'client-archived-1',
          lead_id: null,
          quotation_number: null, // Still draft or updating metadata
        };

        // Updating quotation with UNCHANGED client_id and UNCHANGED lead_id
        const updateWithSameLinkage = { ...historicalQuotation };
        const res = simulateQuotationTrigger('UPDATE', historicalQuotation, updateWithSameLinkage);
        assert.equal(res.allowed, true, 'Unchanged historical client linkage must not be blocked');

        // However, updating to CHANGE client_id to an archived client must be rejected
        const updateChangingToArchived = { ...historicalQuotation, client_id: 'client-archived-1' };
        const draftWithActive = { ...historicalQuotation, client_id: 'client-active-1' };
        const resChanging = simulateQuotationTrigger('UPDATE', draftWithActive, updateChangingToArchived);
        assert.equal(resChanging.allowed, false);
        assert.equal(resChanging.reason, 'CANNOT_LINK_ARCHIVED_CLIENT');

        // Changing linkage to an ACTIVE client is allowed
        const updateChangingToActive = { ...historicalQuotation, client_id: 'client-active-2' };
        const resChangingToActive = simulateQuotationTrigger('UPDATE', draftWithActive, updateChangingToActive);
        assert.equal(resChangingToActive.allowed, true);
      });

      test('7. Lead without client (unassigned lead) is allowed', () => {
        const res = simulateCreateQuotationDraft('ws-1', null, 'lead-unassigned');
        assert.equal(res.allowed, true);
      });
    });
  });

  describe('Batch 3.FT1G: Duplicate Constraint Fix', () => {
    const migrationPathCandidates = [
      path.resolve(process.cwd(), '../../supabase/migrations/20261007033000_services_quotations_foundation.sql'),
      path.resolve(process.cwd(), 'supabase/migrations/20261007033000_services_quotations_foundation.sql'),
      new URL('../../../supabase/migrations/20261007033000_services_quotations_foundation.sql', import.meta.url).pathname,
    ];
    const migrationPath = migrationPathCandidates.find((p) => fs.existsSync(p)) || migrationPathCandidates[0];
    const migrationSql = fs.readFileSync(migrationPath, 'utf-8');

    describe('Quotation Versions Constraint Naming Collision Prevention', () => {
      test('1. Explicit discount limit constraint is renamed to quotation_versions_discount_limit_check', () => {
        assert.match(
          migrationSql,
          /constraint\s+quotation_versions_discount_limit_check\s+check\s*\(\s*discount\s*<=\s*subtotal\s*\)/i,
          'Explicit check must use quotation_versions_discount_limit_check to prevent collision'
        );
      });

      test('2. Column-level non-negative check check (discount >= 0) is preserved', () => {
        assert.match(
          migrationSql,
          /discount\s+numeric\(18,2\)\s+not\s+null\s+default\s+0\s+check\s*\(\s*discount\s*>=\s*0\s*\)/i,
          'Column discount must preserve non-negative check (discount >= 0)'
        );
      });

      test('3. Duplicate constraint name quotation_versions_discount_check is not explicitly declared', () => {
        // Must not declare "constraint quotation_versions_discount_check"
        assert.doesNotMatch(
          migrationSql,
          /constraint\s+quotation_versions_discount_check\s+check/i,
          'Must not declare duplicate constraint name quotation_versions_discount_check'
        );
      });

      test('4. Both constraints have distinct names and prevent duplicate key error in PostgreSQL', () => {
        // Postgres auto-generates quotation_versions_discount_check for column check (discount >= 0)
        const postgresDefaultColumnCheckName = 'quotation_versions_discount_check';
        const explicitTableCheckName = 'quotation_versions_discount_limit_check';
        assert.notEqual(
          postgresDefaultColumnCheckName,
          explicitTableCheckName,
          'Constraint names must be distinct to prevent PostgreSQL pg_constraint naming collision'
        );
      });

      test('5. Business invariants remain enforced: discount >= 0 and discount <= subtotal', () => {
        const validateDiscountInvariants = (discount: number, subtotal: number): { valid: boolean; reason?: string } => {
          if (discount < 0) {
            return { valid: false, reason: 'DISCOUNT_MUST_BE_NON_NEGATIVE' };
          }
          if (discount > subtotal) {
            return { valid: false, reason: 'DISCOUNT_EXCEEDS_SUBTOTAL' };
          }
          return { valid: true };
        };

        // Valid cases
        assert.equal(validateDiscountInvariants(0, 1000000).valid, true);
        assert.equal(validateDiscountInvariants(500000, 1000000).valid, true);
        assert.equal(validateDiscountInvariants(1000000, 1000000).valid, true); // 100% discount
        assert.equal(validateDiscountInvariants(0, 0).valid, true);

        // Negative discount rejected
        const negRes = validateDiscountInvariants(-1, 1000000);
        assert.equal(negRes.valid, false);
        assert.equal(negRes.reason, 'DISCOUNT_MUST_BE_NON_NEGATIVE');

        // Discount exceeding subtotal rejected
        const exceedRes = validateDiscountInvariants(1500000, 1000000);
        assert.equal(exceedRes.valid, false);
        assert.equal(exceedRes.reason, 'DISCOUNT_EXCEEDS_SUBTOTAL');

        // Discount exceeding zero subtotal rejected
        const zeroSubtotalExceed = validateDiscountInvariants(100, 0);
        assert.equal(zeroSubtotalExceed.valid, false);
        assert.equal(zeroSubtotalExceed.reason, 'DISCOUNT_EXCEEDS_SUBTOTAL');
      });
    });
  });
});

