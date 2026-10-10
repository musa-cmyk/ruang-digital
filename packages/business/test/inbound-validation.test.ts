/**
 * @file packages/business/test/inbound-validation.test.ts
 * @description Unit tests for Inbound Request validation (Batch 2.FT2 / 2.FT2A)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  CANONICAL_INBOUND_SOURCES,
  CANONICAL_INBOUND_STATUSES,
  isCanonicalInboundSource,
  isCanonicalInboundStatus,
  validateCreateInboundRequestInput,
  validateUpdateInboundRequestInput,
  validateConvertInboundToLeadInput,
  type InboundRequestSource,
  type InboundRequestStatus,
} from '../src/inbound-validation.ts';

describe('Inbound Request Validation', () => {
  it('accepts all canonical sources', () => {
    const sources: InboundRequestSource[] = [
      'WEBSITE',
      'RFQ',
      'WHATSAPP',
      'INSTAGRAM',
      'REFERRAL',
      'PHONE',
      'MEETING',
      'MANUAL',
    ];
    assert.strictEqual(CANONICAL_INBOUND_SOURCES.length, sources.length);
    for (const s of sources) {
      assert.strictEqual(isCanonicalInboundSource(s), true);
      const res = validateCreateInboundRequestInput({
        source: s,
        sender_name: 'John Doe',
        message: 'Looking for a website rebuild.',
      });
      assert.strictEqual(res.valid, true);
    }
  });

  it('accepts all canonical statuses', () => {
    const statuses: InboundRequestStatus[] = [
      'NEW',
      'REVIEWED',
      'CONVERTED',
      'REJECTED',
      'ARCHIVED',
    ];
    assert.strictEqual(CANONICAL_INBOUND_STATUSES.length, statuses.length);
    for (const st of statuses) {
      assert.strictEqual(isCanonicalInboundStatus(st), true);
    }
  });

  it('rejects invalid source', () => {
    assert.strictEqual(isCanonicalInboundSource('TELEGRAM'), false);
    const res = validateCreateInboundRequestInput({
      source: 'INVALID',
      sender_name: 'John Doe',
      message: 'Hello',
    });
    assert.strictEqual(res.valid, false);
    if (!res.valid) {
      assert.strictEqual(res.field, 'source');
    }
  });

  it('rejects blank sender_name', () => {
    const empty = validateCreateInboundRequestInput({
      source: 'WEBSITE',
      sender_name: '  ',
      message: 'Hello',
    });
    assert.strictEqual(empty.valid, false);
    if (!empty.valid) {
      assert.strictEqual(empty.field, 'sender_name');
    }
  });

  it('rejects blank message', () => {
    const empty = validateCreateInboundRequestInput({
      source: 'WEBSITE',
      sender_name: 'John',
      message: '',
    });
    assert.strictEqual(empty.valid, false);
    if (!empty.valid) {
      assert.strictEqual(empty.field, 'message');
    }
  });

  it('rejects DB-managed review fields on create and update', () => {
    const withReviewOnCreate = validateCreateInboundRequestInput({
      source: 'WEBSITE',
      sender_name: 'John',
      message: 'Hello',
      reviewed_by: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
    });
    assert.strictEqual(withReviewOnCreate.valid, false);
    if (!withReviewOnCreate.valid) {
      assert.strictEqual(withReviewOnCreate.field, 'inbound_request');
    }

    const withReviewOnUpdate = validateUpdateInboundRequestInput({
      reviewed_at: '2026-10-05T00:00:00Z',
    });
    assert.strictEqual(withReviewOnUpdate.valid, false);
    if (!withReviewOnUpdate.valid) {
      assert.strictEqual(withReviewOnUpdate.field, 'inbound_request');
    }
  });

  it('rejects conversion fields through generic update', () => {
    const withConversion = validateUpdateInboundRequestInput({
      status: 'CONVERTED',
      converted_lead_id: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
    });
    assert.strictEqual(withConversion.valid, false);
    if (!withConversion.valid) {
      assert.strictEqual(withConversion.field, 'inbound_request');
    }
  });

  it('rejects invalid service_id or service_package_id UUIDs', () => {
    const invalidService = validateCreateInboundRequestInput({
      source: 'WEBSITE',
      sender_name: 'John',
      message: 'Hello',
      service_id: 'bad-uuid',
    });
    assert.strictEqual(invalidService.valid, false);
    if (!invalidService.valid) {
      assert.strictEqual(invalidService.field, 'service_id');
    }

    const invalidPkg = validateCreateInboundRequestInput({
      source: 'WEBSITE',
      sender_name: 'John',
      message: 'Hello',
      service_package_id: '12345',
    });
    assert.strictEqual(invalidPkg.valid, false);
    if (!invalidPkg.valid) {
      assert.strictEqual(invalidPkg.field, 'service_package_id');
    }
  });

  it('rejects non-string company_name or budget_range', () => {
    const invalidCompany = validateCreateInboundRequestInput({
      source: 'WEBSITE',
      sender_name: 'John',
      message: 'Hello',
      company_name: 12345,
    });
    assert.strictEqual(invalidCompany.valid, false);
    if (!invalidCompany.valid) {
      assert.strictEqual(invalidCompany.field, 'company_name');
    }

    const invalidBudget = validateUpdateInboundRequestInput({
      budget_range: true,
    });
    assert.strictEqual(invalidBudget.valid, false);
    if (!invalidBudget.valid) {
      assert.strictEqual(invalidBudget.field, 'budget_range');
    }
  });

  it('rejects unknown fields on atomic convert inbound to lead input', () => {
    const unknownField = validateConvertInboundToLeadInput({
      inboundRequestId: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
      title: 'Converted Project Lead',
      fake_field: 'arbitrary_payload',
    });
    assert.strictEqual(unknownField.valid, false);
    if (!unknownField.valid) {
      assert.strictEqual(unknownField.field, 'conversion');
    }

    const withStatus = validateConvertInboundToLeadInput({
      inboundRequestId: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
      title: 'Converted Project Lead',
      status: 'CONVERTED',
    });
    assert.strictEqual(withStatus.valid, false);
    if (!withStatus.valid) {
      assert.strictEqual(withStatus.field, 'conversion');
    }

    const withConvertedLeadId = validateConvertInboundToLeadInput({
      inboundRequestId: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
      title: 'Converted Project Lead',
      converted_lead_id: 'b8b7c6d5-e4f3-2109-8765-43210fedcba8',
    });
    assert.strictEqual(withConvertedLeadId.valid, false);
    if (!withConvertedLeadId.valid) {
      assert.strictEqual(withConvertedLeadId.field, 'conversion');
    }
  });

  it('rejects DB-managed workspace_id on atomic convert inbound to lead input', () => {
    const withWorkspace = validateConvertInboundToLeadInput({
      inboundRequestId: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
      title: 'Converted Project Lead',
      workspace_id: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
    });
    assert.strictEqual(withWorkspace.valid, false);
    if (!withWorkspace.valid) {
      assert.strictEqual(withWorkspace.field, 'conversion');
    }
  });
});
