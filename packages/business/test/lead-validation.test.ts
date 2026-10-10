/**
 * @file packages/business/test/lead-validation.test.ts
 * @description Unit tests for Leads Business Validation and Pipeline Transitions (Batch 2.FT1 / 2.FT1A / 2.FT2A)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  CANONICAL_LEAD_SOURCES,
  CANONICAL_LEAD_STATUSES,
  isCanonicalLeadSource,
  isCanonicalLeadStatus,
  validateCreateLeadInput,
  validateUpdateLeadInput,
  validateLeadStatusTransition,
  type LeadSource,
  type LeadStatus,
} from '../src/lead-validation.ts';

describe('Leads Business Validation', () => {
  describe('Canonical Sources and Statuses', () => {
    it('accepts all canonical sources', () => {
      const expectedSources: LeadSource[] = [
        'WEBSITE',
        'RFQ',
        'WHATSAPP',
        'REFERRAL',
        'INSTAGRAM',
        'PHONE',
        'MEETING',
        'MANUAL',
      ];
      assert.strictEqual(CANONICAL_LEAD_SOURCES.length, expectedSources.length);
      for (const source of expectedSources) {
        assert.strictEqual(isCanonicalLeadSource(source), true);
        const result = validateCreateLeadInput({
          title: 'Project Lead',
          contact_name: 'Budi Santoso',
          source,
        });
        assert.strictEqual(result.valid, true);
      }
    });

    it('rejects invalid source', () => {
      assert.strictEqual(isCanonicalLeadSource('TWITTER'), false);
      assert.strictEqual(isCanonicalLeadSource('FACEBOOK'), false);
      assert.strictEqual(isCanonicalLeadSource(''), false);
      assert.strictEqual(isCanonicalLeadSource(123), false);

      const result = validateCreateLeadInput({
        title: 'Project Lead',
        contact_name: 'Budi Santoso',
        source: 'INVALID_SOURCE',
      });
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.strictEqual(result.field, 'source');
      }
    });

    it('accepts all canonical statuses in isCanonicalLeadStatus', () => {
      const expectedStatuses: LeadStatus[] = [
        'NEW',
        'CONTACTED',
        'DISCUSSION',
        'QUALIFIED',
        'QUOTATION',
        'CONVERTED',
        'NOT_QUALIFIED',
        'LOST',
      ];
      assert.strictEqual(CANONICAL_LEAD_STATUSES.length, expectedStatuses.length);
      for (const status of expectedStatuses) {
        assert.strictEqual(isCanonicalLeadStatus(status), true);
      }
    });

    it('rejects invalid status in isCanonicalLeadStatus', () => {
      assert.strictEqual(isCanonicalLeadStatus('PENDING'), false);
      assert.strictEqual(isCanonicalLeadStatus('ACTIVE'), false);
      assert.strictEqual(isCanonicalLeadStatus(''), false);
    });
  });

  describe('Payload Allowlist & Unknown/Fabricated Fields', () => {
    it('rejects create payload containing fake_field', () => {
      const result = validateCreateLeadInput({
        title: 'New Lead',
        contact_name: 'Dewi',
        source: 'WEBSITE',
        fake_field: 'arbitrary_value',
      });
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.strictEqual(result.field, 'lead');
      }
    });

    it('rejects create payload containing DB-managed workspace_id', () => {
      const result = validateCreateLeadInput({
        title: 'New Lead',
        contact_name: 'Dewi',
        source: 'WEBSITE',
        workspace_id: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
      });
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.strictEqual(result.field, 'lead');
      }
    });

    it('rejects create payload containing status (disallowed on creation)', () => {
      for (const status of ['NEW', 'CONTACTED', 'DISCUSSION', 'QUALIFIED', 'QUOTATION', 'CONVERTED', 'NOT_QUALIFIED', 'LOST']) {
        const result = validateCreateLeadInput({
          title: 'New Lead',
          contact_name: 'Dewi',
          source: 'WEBSITE',
          status,
        });
        assert.strictEqual(result.valid, false);
        if (!result.valid) {
          assert.strictEqual(result.field, 'lead');
        }
      }
    });

    it('rejects create payload containing lost_reason (disallowed on creation)', () => {
      const result = validateCreateLeadInput({
        title: 'New Lead',
        contact_name: 'Dewi',
        source: 'WEBSITE',
        lost_reason: 'Budget constraint',
      });
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.strictEqual(result.field, 'lead');
      }
    });

    it('rejects create payload containing inbound_request_id (must use atomic convert_inbound_to_lead RPC)', () => {
      const result = validateCreateLeadInput({
        title: 'New Lead',
        contact_name: 'Dewi',
        source: 'WEBSITE',
        inbound_request_id: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
      });
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.strictEqual(result.field, 'lead');
      }
    });

    it('rejects update payload containing immutable inbound_request_id', () => {
      const result = validateUpdateLeadInput({
        title: 'Updated Lead',
        inbound_request_id: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
      });
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.strictEqual(result.field, 'lead');
      }
    });

    it('rejects update payload containing DB-managed created_by', () => {
      const result = validateUpdateLeadInput({
        title: 'Updated Lead',
        created_by: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
      });
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.strictEqual(result.field, 'lead');
      }
    });

    it('rejects generic update payload containing status (must use changeLeadStatus)', () => {
      const result = validateUpdateLeadInput({
        status: 'CONVERTED',
      });
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.strictEqual(result.field, 'lead');
      }
    });

    it('rejects generic update payload containing archived_at (must use archiveLead)', () => {
      const result = validateUpdateLeadInput({
        archived_at: '2026-10-05T00:00:00Z',
      });
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.strictEqual(result.field, 'lead');
      }
    });
  });

  describe('Required Fields & String Formatting', () => {
    it('rejects blank or whitespace-only title', () => {
      const emptyTitle = validateCreateLeadInput({
        title: '',
        contact_name: 'Budi Santoso',
        source: 'WEBSITE',
      });
      assert.strictEqual(emptyTitle.valid, false);
      if (!emptyTitle.valid) {
        assert.strictEqual(emptyTitle.field, 'title');
      }

      const whitespaceTitle = validateCreateLeadInput({
        title: '   ',
        contact_name: 'Budi Santoso',
        source: 'WEBSITE',
      });
      assert.strictEqual(whitespaceTitle.valid, false);
      if (!whitespaceTitle.valid) {
        assert.strictEqual(whitespaceTitle.field, 'title');
      }
    });

    it('rejects blank or whitespace-only contact_name', () => {
      const emptyContact = validateCreateLeadInput({
        title: 'Web Dev Lead',
        contact_name: '',
        source: 'WEBSITE',
      });
      assert.strictEqual(emptyContact.valid, false);
      if (!emptyContact.valid) {
        assert.strictEqual(emptyContact.field, 'contact_name');
      }

      const whitespaceContact = validateCreateLeadInput({
        title: 'Web Dev Lead',
        contact_name: '   \t  ',
        source: 'WEBSITE',
      });
      assert.strictEqual(whitespaceContact.valid, false);
      if (!whitespaceContact.valid) {
        assert.strictEqual(whitespaceContact.field, 'contact_name');
      }
    });

    it('rejects blank optional email when supplied', () => {
      const emptyEmail = validateCreateLeadInput({
        title: 'Web Dev Lead',
        contact_name: 'Budi',
        source: 'WEBSITE',
        contact_email: '   ',
      });
      assert.strictEqual(emptyEmail.valid, false);
      if (!emptyEmail.valid) {
        assert.strictEqual(emptyEmail.field, 'contact_email');
      }
    });

    it('rejects blank optional phone when supplied', () => {
      const emptyPhone = validateCreateLeadInput({
        title: 'Web Dev Lead',
        contact_name: 'Budi',
        source: 'WEBSITE',
        contact_phone: '',
      });
      assert.strictEqual(emptyPhone.valid, false);
      if (!emptyPhone.valid) {
        assert.strictEqual(emptyPhone.field, 'contact_phone');
      }
    });

    it('accepts valid email and phone when supplied', () => {
      const valid = validateCreateLeadInput({
        title: 'Web Dev Lead',
        contact_name: 'Budi',
        source: 'WEBSITE',
        contact_email: 'budi@example.com',
        contact_phone: '+6281234567890',
      });
      assert.strictEqual(valid.valid, true);
    });

    it('rejects non-string company_name or notes', () => {
      const invalidCompany = validateCreateLeadInput({
        title: 'Web Dev Lead',
        contact_name: 'Budi',
        source: 'WEBSITE',
        company_name: 12345,
      });
      assert.strictEqual(invalidCompany.valid, false);
      if (!invalidCompany.valid) {
        assert.strictEqual(invalidCompany.field, 'company_name');
      }

      const invalidNotes = validateUpdateLeadInput({
        notes: true,
      });
      assert.strictEqual(invalidNotes.valid, false);
      if (!invalidNotes.valid) {
        assert.strictEqual(invalidNotes.field, 'notes');
      }
    });
  });

  describe('LOST Invariant', () => {
    it('rejects LOST status transition without lost_reason', () => {
      const noReason = validateLeadStatusTransition('DISCUSSION', 'LOST');
      assert.strictEqual(noReason.valid, false);
      if (!noReason.valid) {
        assert.strictEqual(noReason.field, 'lost_reason');
      }

      const blankReason = validateLeadStatusTransition('DISCUSSION', 'LOST', '   ');
      assert.strictEqual(blankReason.valid, false);
      if (!blankReason.valid) {
        assert.strictEqual(blankReason.field, 'lost_reason');
      }

      const nullReason = validateLeadStatusTransition('QUALIFIED', 'LOST', null);
      assert.strictEqual(nullReason.valid, false);
      if (!nullReason.valid) {
        assert.strictEqual(nullReason.field, 'lost_reason');
      }
    });

    it('accepts LOST status transition with non-empty lost_reason from allowed stages', () => {
      for (const stage of ['DISCUSSION', 'QUALIFIED', 'QUOTATION'] as LeadStatus[]) {
        const withReason = validateLeadStatusTransition(
          stage,
          'LOST',
          'Klien memilih vendor lain dengan harga lebih rendah'
        );
        assert.strictEqual(withReason.valid, true);
      }
    });

    it('accepts non-LOST status transitions without lost_reason', () => {
      assert.strictEqual(validateLeadStatusTransition('NEW', 'CONTACTED').valid, true);
      assert.strictEqual(validateLeadStatusTransition('CONTACTED', 'DISCUSSION').valid, true);
      assert.strictEqual(validateLeadStatusTransition('DISCUSSION', 'QUALIFIED').valid, true);
      assert.strictEqual(validateLeadStatusTransition('QUALIFIED', 'QUOTATION').valid, true);
      assert.strictEqual(validateLeadStatusTransition('QUOTATION', 'CONVERTED').valid, true);
      assert.strictEqual(validateLeadStatusTransition('DISCUSSION', 'NOT_QUALIFIED').valid, true);
    });
  });

  describe('Optional Relationships & Edge Cases', () => {
    it('accepts manual lead without inbound_request_id', () => {
      const manualLead = validateCreateLeadInput({
        title: 'Manual Referral Lead',
        contact_name: 'Dewi Lestari',
        source: 'MANUAL',
      });
      assert.strictEqual(manualLead.valid, true);
    });

    it('accepts optional client_id linkage with valid UUID', () => {
      const linkedLead = validateCreateLeadInput({
        title: 'Existing Client Upsell',
        contact_name: 'Dewi Lestari',
        source: 'MEETING',
        client_id: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
      });
      assert.strictEqual(linkedLead.valid, true);
    });

    it('rejects invalid client_id UUID format', () => {
      const invalidClient = validateCreateLeadInput({
        title: 'Enterprise ERP',
        contact_name: 'Ahmad',
        source: 'RFQ',
        client_id: 'not-a-uuid',
      });
      assert.strictEqual(invalidClient.valid, false);
      if (!invalidClient.valid) {
        assert.strictEqual(invalidClient.field, 'client_id');
      }
    });

    it('validates estimated_value and follow_up_date calendar formats', () => {
      const validNumbers = validateCreateLeadInput({
        title: 'Enterprise ERP',
        contact_name: 'Ahmad',
        source: 'RFQ',
        estimated_value: 150000000.5,
        follow_up_date: '2026-11-15',
      });
      assert.strictEqual(validNumbers.valid, true);

      // Non-finite estimated_value
      const invalidNumber = validateCreateLeadInput({
        title: 'Enterprise ERP',
        contact_name: 'Ahmad',
        source: 'RFQ',
        estimated_value: NaN,
      });
      assert.strictEqual(invalidNumber.valid, false);
      if (!invalidNumber.valid) {
        assert.strictEqual(invalidNumber.field, 'estimated_value');
      }

      // Regex invalid
      const invalidDateRegex = validateCreateLeadInput({
        title: 'Enterprise ERP',
        contact_name: 'Ahmad',
        source: 'RFQ',
        follow_up_date: '15-11-2026',
      });
      assert.strictEqual(invalidDateRegex.valid, false);
      if (!invalidDateRegex.valid) {
        assert.strictEqual(invalidDateRegex.field, 'follow_up_date');
      }

      // Calendar invalid (Feb 30th)
      const invalidCalendarDate = validateCreateLeadInput({
        title: 'Enterprise ERP',
        contact_name: 'Ahmad',
        source: 'RFQ',
        follow_up_date: '2026-02-30',
      });
      assert.strictEqual(invalidCalendarDate.valid, false);
      if (!invalidCalendarDate.valid) {
        assert.strictEqual(invalidCalendarDate.field, 'follow_up_date');
      }
    });
  });

  describe('Pipeline Status Transitions', () => {
    it('allows identical status transition (no-op)', () => {
      assert.strictEqual(validateLeadStatusTransition('NEW', 'NEW').valid, true);
      assert.strictEqual(validateLeadStatusTransition('DISCUSSION', 'DISCUSSION').valid, true);
      assert.strictEqual(validateLeadStatusTransition('CONVERTED', 'CONVERTED').valid, true);
    });

    it('allows sequential forward canonical pipeline transitions', () => {
      assert.strictEqual(validateLeadStatusTransition('NEW', 'CONTACTED').valid, true);
      assert.strictEqual(validateLeadStatusTransition('CONTACTED', 'DISCUSSION').valid, true);
      assert.strictEqual(validateLeadStatusTransition('DISCUSSION', 'QUALIFIED').valid, true);
      assert.strictEqual(validateLeadStatusTransition('QUALIFIED', 'QUOTATION').valid, true);
      assert.strictEqual(validateLeadStatusTransition('QUOTATION', 'CONVERTED').valid, true);
    });

    it('rejects skip-stage transitions in forward pipeline', () => {
      assert.strictEqual(validateLeadStatusTransition('NEW', 'DISCUSSION').valid, false);
      assert.strictEqual(validateLeadStatusTransition('NEW', 'QUALIFIED').valid, false);
      assert.strictEqual(validateLeadStatusTransition('NEW', 'QUOTATION').valid, false);
      assert.strictEqual(validateLeadStatusTransition('NEW', 'CONVERTED').valid, false);

      assert.strictEqual(validateLeadStatusTransition('CONTACTED', 'QUALIFIED').valid, false);
      assert.strictEqual(validateLeadStatusTransition('CONTACTED', 'QUOTATION').valid, false);
      assert.strictEqual(validateLeadStatusTransition('CONTACTED', 'CONVERTED').valid, false);

      assert.strictEqual(validateLeadStatusTransition('DISCUSSION', 'QUOTATION').valid, false);
      assert.strictEqual(validateLeadStatusTransition('DISCUSSION', 'CONVERTED').valid, false);

      assert.strictEqual(validateLeadStatusTransition('QUALIFIED', 'CONVERTED').valid, false);
    });

    it('rejects backwards regression in pipeline', () => {
      const reg1 = validateLeadStatusTransition('CONTACTED', 'NEW');
      assert.strictEqual(reg1.valid, false);

      const reg2 = validateLeadStatusTransition('QUALIFIED', 'CONTACTED');
      assert.strictEqual(reg2.valid, false);

      const reg3 = validateLeadStatusTransition('QUOTATION', 'DISCUSSION');
      assert.strictEqual(reg3.valid, false);
    });

    it('allows branching to NOT_QUALIFIED from early stages only', () => {
      assert.strictEqual(validateLeadStatusTransition('NEW', 'NOT_QUALIFIED').valid, true);
      assert.strictEqual(validateLeadStatusTransition('CONTACTED', 'NOT_QUALIFIED').valid, true);
      assert.strictEqual(validateLeadStatusTransition('DISCUSSION', 'NOT_QUALIFIED').valid, true);

      // Cannot mark NOT_QUALIFIED after qualified or in quotation
      const afterQual = validateLeadStatusTransition('QUALIFIED', 'NOT_QUALIFIED');
      assert.strictEqual(afterQual.valid, false);
      const afterQuote = validateLeadStatusTransition('QUOTATION', 'NOT_QUALIFIED');
      assert.strictEqual(afterQuote.valid, false);
    });

    it('allows branching to LOST from active evaluation stages', () => {
      assert.strictEqual(validateLeadStatusTransition('DISCUSSION', 'LOST', 'Klien memilih vendor lain').valid, true);
      assert.strictEqual(validateLeadStatusTransition('QUALIFIED', 'LOST', 'Budget tidak mencukupi').valid, true);
      assert.strictEqual(validateLeadStatusTransition('QUOTATION', 'LOST', 'Proyek ditunda oleh klien').valid, true);

      // Cannot mark LOST directly from NEW without contacting
      const fromNew = validateLeadStatusTransition('NEW', 'LOST', 'Alasan apapun');
      assert.strictEqual(fromNew.valid, false);
    });

    it('prohibits any transitions out of terminal states', () => {
      // From CONVERTED
      assert.strictEqual(validateLeadStatusTransition('CONVERTED', 'NEW').valid, false);
      assert.strictEqual(validateLeadStatusTransition('CONVERTED', 'QUOTATION').valid, false);
      assert.strictEqual(validateLeadStatusTransition('CONVERTED', 'LOST').valid, false);

      // From NOT_QUALIFIED
      assert.strictEqual(validateLeadStatusTransition('NOT_QUALIFIED', 'NEW').valid, false);
      assert.strictEqual(validateLeadStatusTransition('NOT_QUALIFIED', 'CONTACTED').valid, false);

      // From LOST
      assert.strictEqual(validateLeadStatusTransition('LOST', 'NEW').valid, false);
      assert.strictEqual(validateLeadStatusTransition('LOST', 'DISCUSSION').valid, false);
    });
  });
});
