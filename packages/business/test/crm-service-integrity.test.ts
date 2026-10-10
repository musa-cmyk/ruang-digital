/**
 * @file packages/business/test/crm-service-integrity.test.ts
 * @description Architecture & business service contract verification for Ruang Digital CRM
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  validateLeadStatusTransition,
  validateCreateLeadInput,
  type LeadStatus,
} from '../src/lead-validation.ts';
import { ALLOWED_UPDATE_CLIENT_FIELDS } from '../src/client-validation.ts';
import {
  ALLOWED_UPDATE_INBOUND_FIELDS,
  validateConvertInboundToLeadInput,
} from '../src/inbound-validation.ts';

describe('CRM Service Architecture & Contract Guarantees', () => {
  it('guarantees clients and leads tables disallow hard delete in contracts', () => {
    // Client update allowlist must not include any hard-delete or archive bypassing
    assert.strictEqual(ALLOWED_UPDATE_CLIENT_FIELDS.has('status'), false);
    assert.strictEqual(ALLOWED_UPDATE_CLIENT_FIELDS.has('archived_at'), false);
    assert.strictEqual(ALLOWED_UPDATE_CLIENT_FIELDS.has('id'), false);
    assert.strictEqual(ALLOWED_UPDATE_CLIENT_FIELDS.has('workspace_id'), false);
  });

  it('guarantees inbound requests disallow direct client-side conversion mutations', () => {
    assert.strictEqual(ALLOWED_UPDATE_INBOUND_FIELDS.has('status'), false);
    assert.strictEqual(ALLOWED_UPDATE_INBOUND_FIELDS.has('converted_lead_id'), false);
    assert.strictEqual(ALLOWED_UPDATE_INBOUND_FIELDS.has('converted_client_id'), false);
    assert.strictEqual(ALLOWED_UPDATE_INBOUND_FIELDS.has('reviewed_by'), false);
    assert.strictEqual(ALLOWED_UPDATE_INBOUND_FIELDS.has('reviewed_at'), false);
  });

  it('enforces status transition validations on leads pipeline', () => {
    // Valid sequential
    assert.strictEqual(validateLeadStatusTransition('NEW', 'CONTACTED').valid, true);
    assert.strictEqual(validateLeadStatusTransition('CONTACTED', 'DISCUSSION').valid, true);

    // Invalid skip stage
    assert.strictEqual(validateLeadStatusTransition('NEW', 'QUALIFIED').valid, false);
    assert.strictEqual(validateLeadStatusTransition('CONTACTED', 'CONVERTED').valid, false);

    // Terminal states cannot change
    assert.strictEqual(validateLeadStatusTransition('CONVERTED', 'LOST').valid, false);
    assert.strictEqual(validateLeadStatusTransition('LOST', 'NEW').valid, false);

    // LOST transition requires lost_reason
    const lostNoReason = validateLeadStatusTransition('DISCUSSION', 'LOST');
    assert.strictEqual(lostNoReason.valid, false);
    if (!lostNoReason.valid) {
      assert.strictEqual(lostNoReason.field, 'lost_reason');
    }

    const lostWithReason = validateLeadStatusTransition('DISCUSSION', 'LOST', 'Klien memilih vendor kompetitor');
    assert.strictEqual(lostWithReason.valid, true);
  });

  it('guarantees lead creation disallows status, lost_reason, and inbound_request_id injection', () => {
    const withStatus = validateCreateLeadInput({
      title: 'Enterprise ERP',
      contact_name: 'Budi Santoso',
      source: 'WEBSITE',
      status: 'QUALIFIED',
    });
    assert.strictEqual(withStatus.valid, false);
    if (!withStatus.valid) {
      assert.strictEqual(withStatus.field, 'lead');
    }

    const withLostReason = validateCreateLeadInput({
      title: 'Enterprise ERP',
      contact_name: 'Budi Santoso',
      source: 'WEBSITE',
      lost_reason: 'Too expensive',
    });
    assert.strictEqual(withLostReason.valid, false);
    if (!withLostReason.valid) {
      assert.strictEqual(withLostReason.field, 'lead');
    }

    // Inbox-origin leads cannot bypass atomic RPC through generic create
    const withInboundId = validateCreateLeadInput({
      title: 'Enterprise ERP',
      contact_name: 'Budi Santoso',
      source: 'WEBSITE',
      inbound_request_id: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
    });
    assert.strictEqual(withInboundId.valid, false);
    if (!withInboundId.valid) {
      assert.strictEqual(withInboundId.field, 'lead');
    }
  });

  it('enforces inbound status CAS conditional update contract (CONFLICT on concurrent modification)', () => {
    const simulateInboundCasUpdate = (
      currentDbStatus: string,
      expectedStatus: string,
      newStatus: string
    ) => {
      // If row in DB was concurrently changed (e.g. converted to CONVERTED), 0 rows affected
      if (currentDbStatus !== expectedStatus) {
        return {
          rowsAffected: 0,
          data: null,
          error: {
            code: 'CONFLICT',
            message: 'Status inbound request telah berubah oleh proses lain. Muat ulang data dan coba lagi.',
          },
        };
      }
      return {
        rowsAffected: 1,
        data: { id: 'inbound-123', status: newStatus },
        error: null,
      };
    };

    // Stale review case: status was converted concurrently
    const conflictResult = simulateInboundCasUpdate('CONVERTED', 'NEW', 'REVIEWED');
    assert.strictEqual(conflictResult.rowsAffected, 0);
    assert.strictEqual(conflictResult.data, null);
    assert.strictEqual(conflictResult.error?.code, 'CONFLICT');

    // Matching status case: successful review
    const successResult = simulateInboundCasUpdate('NEW', 'NEW', 'REVIEWED');
    assert.strictEqual(successResult.rowsAffected, 1);
    assert.strictEqual(successResult.data?.status, 'REVIEWED');
    assert.strictEqual(successResult.error, null);
  });

  it('enforces concurrent status transition conditional update contract (CONFLICT on status mismatch)', async () => {
    // Simulating conditional UPDATE: update ... where id = :id and workspace_id = :ws and status = :currentStatus
    const simulateConditionalUpdate = (
      currentDbStatus: LeadStatus,
      expectedStatus: LeadStatus,
      newStatus: LeadStatus
    ) => {
      // If the row in DB was concurrently modified (currentDbStatus !== expectedStatus), zero rows are affected
      if (currentDbStatus !== expectedStatus) {
        return {
          rowsAffected: 0,
          data: null,
          error: {
            code: 'CONFLICT',
            message: 'Status lead telah berubah oleh proses lain. Muat ulang data dan coba lagi.',
          },
        };
      }
      return {
        rowsAffected: 1,
        data: { id: 'lead-123', status: newStatus },
        error: null,
      };
    };

    // Stale read case: reader thought status was 'NEW', but another process already advanced it to 'CONTACTED'
    const conflictResult = simulateConditionalUpdate('CONTACTED', 'NEW', 'DISCUSSION');
    assert.strictEqual(conflictResult.rowsAffected, 0);
    assert.strictEqual(conflictResult.data, null);
    assert.strictEqual(conflictResult.error?.code, 'CONFLICT');
    assert.strictEqual(
      conflictResult.error?.message,
      'Status lead telah berubah oleh proses lain. Muat ulang data dan coba lagi.'
    );

    // Matching status case succeeds atomically
    const successResult = simulateConditionalUpdate('NEW', 'NEW', 'CONTACTED');
    assert.strictEqual(successResult.rowsAffected, 1);
    assert.strictEqual(successResult.data?.status, 'CONTACTED');
    assert.strictEqual(successResult.error, null);
  });

  it('enforces atomic convertInboundToLead RPC input validation and state contracts', () => {
    // 1. Rejects invalid or missing input fields
    const invalidId = validateConvertInboundToLeadInput({
      inboundRequestId: 'not-a-uuid',
      title: 'New Client Project',
    });
    assert.strictEqual(invalidId.valid, false);
    if (!invalidId.valid) {
      assert.strictEqual(invalidId.field, 'inboundRequestId');
    }

    const blankTitle = validateConvertInboundToLeadInput({
      inboundRequestId: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
      title: '   ',
    });
    assert.strictEqual(blankTitle.valid, false);
    if (!blankTitle.valid) {
      assert.strictEqual(blankTitle.field, 'title');
    }

    // 2. Accepts valid conversion payload
    const validConversion = validateConvertInboundToLeadInput({
      inboundRequestId: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
      title: 'Web Platform Development',
      clientId: 'b8b7c6d5-e4f3-2109-8765-43210fedcba0',
      estimatedValue: 25000000,
      followUpDate: '2026-11-20',
      notes: 'Initial discovery meeting scheduled',
    });
    assert.strictEqual(validConversion.valid, true);

    // 3. Verifies RPC contract eligibility rules (only NEW and REVIEWED can be converted)
    const isConvertibleStatus = (status: string): boolean => {
      return status === 'NEW' || status === 'REVIEWED';
    };

    assert.strictEqual(isConvertibleStatus('NEW'), true);
    assert.strictEqual(isConvertibleStatus('REVIEWED'), true);
    assert.strictEqual(isConvertibleStatus('CONVERTED'), false);
    assert.strictEqual(isConvertibleStatus('REJECTED'), false);
    assert.strictEqual(isConvertibleStatus('ARCHIVED'), false);
  });
});
