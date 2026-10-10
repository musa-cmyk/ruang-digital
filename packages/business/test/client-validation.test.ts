/**
 * @file packages/business/test/client-validation.test.ts
 * @description Unit tests for Clients, Contacts, and Communications validation (Batch 2.FT2 / 2.FT2A)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  CANONICAL_CLIENT_TYPES,
  CANONICAL_COMMUNICATION_TYPES,
  isCanonicalClientType,
  isCanonicalCommunicationType,
  validateCreateClientInput,
  validateUpdateClientInput,
  validateCreateContactInput,
  validateUpdateContactInput,
  validateCreateCommunicationInput,
  validateUpdateCommunicationInput,
  type ClientType,
  type CommunicationType,
} from '../src/client-validation.ts';

describe('Client Validation', () => {
  it('accepts all canonical client types', () => {
    const types: ClientType[] = ['INDIVIDUAL', 'COMPANY', 'ORGANIZATION'];
    assert.strictEqual(CANONICAL_CLIENT_TYPES.length, types.length);
    for (const t of types) {
      assert.strictEqual(isCanonicalClientType(t), true);
      const res = validateCreateClientInput({
        name: 'Acme Corp',
        type: t,
      });
      assert.strictEqual(res.valid, true);
    }
  });

  it('rejects invalid client type', () => {
    assert.strictEqual(isCanonicalClientType('PERSONAL'), false);
    assert.strictEqual(isCanonicalClientType('GOVERNMENT'), false);
    const res = validateCreateClientInput({
      name: 'Acme Corp',
      type: 'INVALID_TYPE',
    });
    assert.strictEqual(res.valid, false);
    if (!res.valid) {
      assert.strictEqual(res.field, 'type');
    }
  });

  it('rejects blank or whitespace-only name', () => {
    const emptyName = validateCreateClientInput({
      name: '',
      type: 'COMPANY',
    });
    assert.strictEqual(emptyName.valid, false);
    if (!emptyName.valid) {
      assert.strictEqual(emptyName.field, 'name');
    }

    const whitespaceName = validateCreateClientInput({
      name: '   ',
      type: 'COMPANY',
    });
    assert.strictEqual(whitespaceName.valid, false);
    if (!whitespaceName.valid) {
      assert.strictEqual(whitespaceName.field, 'name');
    }
  });

  it('rejects blank optional email when supplied', () => {
    const res = validateCreateClientInput({
      name: 'Acme Corp',
      type: 'COMPANY',
      email: '   ',
    });
    assert.strictEqual(res.valid, false);
    if (!res.valid) {
      assert.strictEqual(res.field, 'email');
    }
  });

  it('rejects blank optional phone when supplied', () => {
    const res = validateCreateClientInput({
      name: 'Acme Corp',
      type: 'COMPANY',
      phone: '',
    });
    assert.strictEqual(res.valid, false);
    if (!res.valid) {
      assert.strictEqual(res.field, 'phone');
    }
  });

  it('rejects website field as fabricated non-canonical field', () => {
    const res = validateCreateClientInput({
      name: 'Acme Corp',
      type: 'COMPANY',
      website: 'https://acme.com',
    });
    assert.strictEqual(res.valid, false);
    if (!res.valid) {
      assert.strictEqual(res.field, 'client');
    }
  });

  it('rejects non-string optional fields on client input', () => {
    const numberAddress = validateCreateClientInput({
      name: 'Acme Corp',
      type: 'COMPANY',
      address: 12345,
    });
    assert.strictEqual(numberAddress.valid, false);
    if (!numberAddress.valid) {
      assert.strictEqual(numberAddress.field, 'address');
    }

    const booleanNotes = validateCreateClientInput({
      name: 'Acme Corp',
      type: 'COMPANY',
      notes: true,
    });
    assert.strictEqual(booleanNotes.valid, false);
    if (!booleanNotes.valid) {
      assert.strictEqual(booleanNotes.field, 'notes');
    }
  });

  it('rejects unknown fields on create', () => {
    const res = validateCreateClientInput({
      name: 'Acme Corp',
      type: 'COMPANY',
      fake_field: 'arbitrary',
    });
    assert.strictEqual(res.valid, false);
    if (!res.valid) {
      assert.strictEqual(res.field, 'client');
    }
  });

  it('rejects DB-managed fields on create and update', () => {
    const dbManagedOnCreate = validateCreateClientInput({
      name: 'Acme Corp',
      type: 'COMPANY',
      workspace_id: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
    });
    assert.strictEqual(dbManagedOnCreate.valid, false);
    if (!dbManagedOnCreate.valid) {
      assert.strictEqual(dbManagedOnCreate.field, 'client');
    }

    const dbManagedOnUpdate = validateUpdateClientInput({
      name: 'Acme Corp',
      status: 'ARCHIVED',
    });
    assert.strictEqual(dbManagedOnUpdate.valid, false);
    if (!dbManagedOnUpdate.valid) {
      assert.strictEqual(dbManagedOnUpdate.field, 'client');
    }
  });
});

describe('Client Contact Validation', () => {
  it('rejects blank or whitespace-only contact name', () => {
    const empty = validateCreateContactInput({
      name: '',
    });
    assert.strictEqual(empty.valid, false);
    if (!empty.valid) {
      assert.strictEqual(empty.field, 'name');
    }

    const whitespace = validateCreateContactInput({
      name: '   ',
    });
    assert.strictEqual(whitespace.valid, false);
    if (!whitespace.valid) {
      assert.strictEqual(whitespace.field, 'name');
    }
  });

  it('accepts valid contact with optional fields', () => {
    const valid = validateCreateContactInput({
      name: 'Budi Santoso',
      position: 'CTO',
      email: 'budi@example.com',
      phone: '+628123456789',
      is_primary: true,
      notes: 'Main technical contact',
    });
    assert.strictEqual(valid.valid, true);
  });

  it('validates is_primary is a boolean', () => {
    const invalidPrimary = validateCreateContactInput({
      name: 'Budi Santoso',
      is_primary: 'yes',
    });
    assert.strictEqual(invalidPrimary.valid, false);
    if (!invalidPrimary.valid) {
      assert.strictEqual(invalidPrimary.field, 'is_primary');
    }
  });

  it('rejects non-string position or notes on contact', () => {
    const nonStringPosition = validateCreateContactInput({
      name: 'Budi',
      position: 12345,
    });
    assert.strictEqual(nonStringPosition.valid, false);
    if (!nonStringPosition.valid) {
      assert.strictEqual(nonStringPosition.field, 'position');
    }

    const nonStringNotes = validateUpdateContactInput({
      notes: false,
    });
    assert.strictEqual(nonStringNotes.valid, false);
    if (!nonStringNotes.valid) {
      assert.strictEqual(nonStringNotes.field, 'notes');
    }
  });

  it('rejects unknown fields on contact input', () => {
    const res = validateCreateContactInput({
      name: 'Budi Santoso',
      client_id: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
    });
    assert.strictEqual(res.valid, false);
    if (!res.valid) {
      assert.strictEqual(res.field, 'contact');
    }
  });
});

describe('Client Communication Validation', () => {
  it('accepts canonical communication types INBOUND and OUTBOUND', () => {
    const types: CommunicationType[] = ['INBOUND', 'OUTBOUND'];
    assert.strictEqual(CANONICAL_COMMUNICATION_TYPES.length, 2);
    for (const t of types) {
      assert.strictEqual(isCanonicalCommunicationType(t), true);
      const res = validateCreateCommunicationInput({
        channel: 'WHATSAPP',
        type: t,
        summary: 'Discussed project scope',
      });
      assert.strictEqual(res.valid, true);
    }
  });

  it('rejects invalid communication type', () => {
    assert.strictEqual(isCanonicalCommunicationType('INTERNAL'), false);
    const res = validateCreateCommunicationInput({
      channel: 'EMAIL',
      type: 'INTERNAL',
      summary: 'Internal note',
    });
    assert.strictEqual(res.valid, false);
    if (!res.valid) {
      assert.strictEqual(res.field, 'type');
    }
  });

  it('rejects blank channel or summary', () => {
    const emptyChannel = validateCreateCommunicationInput({
      channel: '',
      type: 'INBOUND',
      summary: 'Summary text',
    });
    assert.strictEqual(emptyChannel.valid, false);
    if (!emptyChannel.valid) {
      assert.strictEqual(emptyChannel.field, 'channel');
    }

    const emptySummary = validateCreateCommunicationInput({
      channel: 'EMAIL',
      type: 'INBOUND',
      summary: '   ',
    });
    assert.strictEqual(emptySummary.valid, false);
    if (!emptySummary.valid) {
      assert.strictEqual(emptySummary.field, 'summary');
    }
  });

  it('rejects invalid project_id and lead_id UUIDs', () => {
    const invalidProject = validateCreateCommunicationInput({
      channel: 'EMAIL',
      type: 'INBOUND',
      summary: 'Project check',
      project_id: 'non-uuid-string',
    });
    assert.strictEqual(invalidProject.valid, false);
    if (!invalidProject.valid) {
      assert.strictEqual(invalidProject.field, 'project_id');
    }

    const invalidLead = validateCreateCommunicationInput({
      channel: 'EMAIL',
      type: 'INBOUND',
      summary: 'Lead check',
      lead_id: '12345',
    });
    assert.strictEqual(invalidLead.valid, false);
    if (!invalidLead.valid) {
      assert.strictEqual(invalidLead.field, 'lead_id');
    }
  });

  it('rejects impossible follow_up_date on communication', () => {
    const impossibleDate = validateCreateCommunicationInput({
      channel: 'EMAIL',
      type: 'INBOUND',
      summary: 'Meeting follow-up',
      follow_up_date: '2026-02-30',
    });
    assert.strictEqual(impossibleDate.valid, false);
    if (!impossibleDate.valid) {
      assert.strictEqual(impossibleDate.field, 'follow_up_date');
    }
  });

  it('rejects DB-managed fields on communication input', () => {
    const res = validateCreateCommunicationInput({
      channel: 'EMAIL',
      type: 'OUTBOUND',
      summary: 'Quotation sent',
      created_by: 'a8b7c6d5-e4f3-2109-8765-43210fedcba9',
    });
    assert.strictEqual(res.valid, false);
    if (!res.valid) {
      assert.strictEqual(res.field, 'communication');
    }
  });
});
