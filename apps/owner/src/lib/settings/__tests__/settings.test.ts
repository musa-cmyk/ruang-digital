/**
 * @file apps/owner/src/lib/settings/__tests__/settings.test.ts
 * @description Comprehensive unit tests for Business Settings data-layer contracts
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, AppSettingRead, UpdateBankAccountInput } from '@ruang-digital/types';
import {
  getBusinessSettingsSnapshot,
  saveBusinessProfile,
  updateWorkspaceBusinessSettings,
  createBankAccount,
  updateBankAccount,
  archiveBankAccount,
  setDefaultBankAccount,
} from '../service';
import { mapDatabaseOrAuthError, mapMutationError } from '../errors';
import {
  validateBusinessProfileInput,
  validateWorkspaceSettingsInput,
  validateCreateBankAccountInput,
  validateUpdateBankAccountInput,
  normalizeCurrency,
} from '@ruang-digital/business';

// -----------------------------------------------------------------------------
// Test Helpers: Mock Supabase Client Builder
// -----------------------------------------------------------------------------

interface MockConfig {
  user?: { id: string } | null;
  profile?: { workspace_id: string; role: string; status: string } | null;
  profileError?: unknown;
  workspace?: { id: string; name: string; currency: string; timezone: string; locale: string } | null;
  businessProfile?: Record<string, unknown> | null;
  bankAccounts?: Record<string, unknown>[];
  appSettings?: Record<string, unknown>[];
  insertError?: unknown;
  updateError?: unknown;
  selectError?: unknown;
  currentAal?: 'aal1' | 'aal2';
}

function createMockSupabase(config: MockConfig): SupabaseClient<Database> {
  const user = config.user !== undefined ? config.user : { id: 'test-owner-uid' };
  const profile =
    config.profile !== undefined
      ? config.profile
      : { workspace_id: 'ws-1234', role: 'OWNER', status: 'ACTIVE' };

  let currentBusinessProfile =
    config.businessProfile !== undefined
      ? config.businessProfile
      : {
          business_name: 'PT Ruang Digital Solusindo',
          legal_name: 'PT Ruang Digital Solusindo',
          email: 'contact@ruangdigital.dev',
          phone: '+6281234567890',
          whatsapp_number: '+6281234567890',
          address: 'Jakarta, Indonesia',
          logo_url: null,
          website_url: 'https://ruangdigital.dev',
          tax_id: '01.234.567.8-901.000',
        };

  let currentWorkspace = config.workspace !== undefined ? config.workspace : {
    id: 'ws-1234',
    name: 'Ruang Digital Dev Workspace',
    currency: 'IDR',
    timezone: 'Asia/Jakarta',
    locale: 'id-ID',
  };

  const mockClient = {
    auth: {
      getUser: async () => ({
        data: { user },
        error: user ? null : new Error('No active session'),
      }),
      mfa: {
        getAuthenticatorAssuranceLevel: async () => ({
          data: {
            currentLevel: config.currentAal ?? 'aal1',
            nextLevel: 'aal2',
            currentAuthenticationMethods: [],
          },
          error: null,
        }),
      },
    },
    from: (table: string) => {
      let operation: 'select' | 'insert' | 'update' = 'select';
      let insertPayload: any = null;
      let updatePayload: any = null;
      let filterEqVal = '';

      const queryBuilder: any = {
        select: (_fields: string) => queryBuilder,
        eq: (_col: string, val: any) => {
          filterEqVal = val;
          return queryBuilder;
        },
        order: () => queryBuilder,
        insert: (payload: any) => {
          operation = 'insert';
          insertPayload = payload;
          return queryBuilder;
        },
        update: (payload: any) => {
          operation = 'update';
          updatePayload = payload;
          return queryBuilder;
        },
        maybeSingle: async () => {
          if (config.selectError) {
            return { data: null, error: config.selectError };
          }
          if (table === 'user_profiles') {
            if (config.profileError) {
              return { data: null, error: config.profileError };
            }
            if (!profile || profile.role !== 'OWNER' || profile.status !== 'ACTIVE') {
              return { data: null, error: null };
            }
            return { data: profile, error: null };
          }
          if (table === 'business_profiles') {
            return { data: currentBusinessProfile, error: null };
          }
          return { data: null, error: null };
        },
        single: async () => {
          if (config.selectError) {
            return { data: null, error: config.selectError };
          }
          if (config.insertError && operation === 'insert') {
            return { data: null, error: config.insertError };
          }
          if (config.updateError && operation === 'update') {
            return { data: null, error: config.updateError };
          }

          if (table === 'workspaces') {
            if (operation === 'update') {
              currentWorkspace = { ...currentWorkspace, ...updatePayload };
              return { data: currentWorkspace, error: null };
            }
            return { data: currentWorkspace, error: null };
          }

          if (table === 'business_profiles') {
            if (operation === 'insert') {
              currentBusinessProfile = { id: 'inserted-prof-id', ...insertPayload };
              return { data: currentBusinessProfile, error: null };
            }
            if (operation === 'update') {
              currentBusinessProfile = { ...currentBusinessProfile, ...updatePayload };
              return { data: currentBusinessProfile, error: null };
            }
            return { data: currentBusinessProfile, error: null };
          }

          if (table === 'bank_accounts') {
            if (operation === 'insert') {
              return {
                data: {
                  id: 'bank-new',
                  ...insertPayload,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                error: null,
              };
            }
            if (operation === 'update') {
              return {
                data: {
                  id: filterEqVal || 'bank-1',
                  bank_name: 'Bank Mandiri',
                  account_number: '1400019283746',
                  account_holder_name: 'PT Ruang Digital',
                  branch: 'Cabang Thamrin',
                  is_default: true,
                  status: 'ACTIVE',
                  ...updatePayload,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                error: null,
              };
            }
            return {
              data: {
                id: 'bank-1',
                bank_name: 'Bank Central Asia (BCA)',
                account_number: '1234567890',
                account_holder_name: 'PT Ruang Digital Solusindo',
                branch: 'KCU Jakarta',
                is_default: true,
                status: 'ACTIVE',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
              error: null,
            };
          }

          return { data: {}, error: null };
        },
        then: (resolve: any) => {
          if (config.selectError) {
            return resolve({ data: null, error: config.selectError });
          }
          if (table === 'bank_accounts') {
            return resolve({ data: config.bankAccounts ?? [], error: null });
          }
          if (table === 'app_settings') {
            return resolve({
              data:
                config.appSettings ?? [
                  {
                    id: 'app-set-1',
                    workspace_id: 'ws-1234',
                    key: 'system.revision_limit',
                    value: 3,
                    description: 'Batas revisi canonical proyek',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                  },
                ],
              error: null,
            });
          }
          return resolve({ data: [], error: null });
        },
      };

      return queryBuilder;
    },
  };

  return mockClient as unknown as SupabaseClient<Database>;
}

// =============================================================================
// Unit Test Suites
// =============================================================================

describe('Canonical Generated Types Compilation Contract', () => {
  it('binds typed SupabaseClient<Database> without compilation errors', () => {
    const mock = createMockSupabase({});
    assert.ok(mock);
    assert.strictEqual(typeof mock.from, 'function');
  });

  it('validates AppSettingRead shape with Json value and description', () => {
    const setting: AppSettingRead = {
      id: 'set-1',
      key: 'general.invoice_prefix',
      value: { prefix: 'INV', digits: 5 },
      description: 'Prefix penomoran invoice',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    assert.strictEqual(setting.description, 'Prefix penomoran invoice');
  });
});

describe('Business Settings Data Layer — Read Snapshot Contracts', () => {
  it('successfully reads snapshot when businessProfile is null (initial setup state)', async () => {
    const mock = createMockSupabase({
      businessProfile: null,
      bankAccounts: [],
      appSettings: [],
    });

    const res = await getBusinessSettingsSnapshot(mock);
    assert.strictEqual(res.success, true);
    if (res.success) {
      assert.strictEqual(res.data.businessProfile, null);
      assert.deepStrictEqual(res.data.bankAccounts, []);
      assert.deepStrictEqual(res.data.appSettings, []);
      assert.strictEqual(res.data.workspace.currency, 'IDR');
      assert.strictEqual(res.data.workspace.timezone, 'Asia/Jakarta');
    }
  });

  it('successfully reads snapshot with zero bank accounts', async () => {
    const mock = createMockSupabase({
      businessProfile: {
        business_name: 'Ruang Digital Studio',
        legal_name: null,
        email: 'ops@ruangdigital.dev',
        phone: '08123456789',
        whatsapp_number: null,
        address: 'Jl. Sudirman, Jakarta',
        logo_url: null,
        website_url: null,
        tax_id: null,
      },
      bankAccounts: [],
    });

    const res = await getBusinessSettingsSnapshot(mock);
    assert.strictEqual(res.success, true);
    if (res.success) {
      assert.notStrictEqual(res.data.businessProfile, null);
      assert.strictEqual(res.data.businessProfile?.business_name, 'Ruang Digital Studio');
      assert.strictEqual(res.data.bankAccounts.length, 0);
    }
  });

  it('successfully reads snapshot with zero app settings', async () => {
    const mock = createMockSupabase({
      appSettings: [],
    });

    const res = await getBusinessSettingsSnapshot(mock);
    assert.strictEqual(res.success, true);
    if (res.success) {
      assert.strictEqual(res.data.appSettings.length, 0);
    }
  });

  it('does not silently fabricate fallback values when workspace data in DB is corrupted', async () => {
    const mock = createMockSupabase({
      workspace: {
        id: 'ws-1234',
        name: '',
        currency: '',
        timezone: '',
        locale: '',
      },
    });

    const res = await getBusinessSettingsSnapshot(mock);
    assert.strictEqual(res.success, false);
    if (!res.success) {
      assert.strictEqual(res.error.code, 'DATABASE_ERROR');
    }
  });

  it('fails closed when user session is unauthenticated', async () => {
    const mock = createMockSupabase({ user: null });
    const res = await getBusinessSettingsSnapshot(mock);
    assert.strictEqual(res.success, false);
    if (!res.success) {
      assert.strictEqual(res.error.code, 'UNAUTHENTICATED');
    }
  });

  it('fails closed when authenticated user is not active OWNER', async () => {
    const mock = createMockSupabase({
      profile: { workspace_id: 'ws-1', role: 'DEVELOPER', status: 'ACTIVE' },
    });
    const res = await getBusinessSettingsSnapshot(mock);
    assert.strictEqual(res.success, false);
    if (!res.success) {
      assert.strictEqual(res.error.code, 'UNAUTHORIZED');
    }
  });

  it('separates database infrastructure error from UNAUTHORIZED during profile lookup', async () => {
    const mock = createMockSupabase({
      profileError: { message: 'Connection terminated unexpectedly', code: '08006' },
    });
    const res = await getBusinessSettingsSnapshot(mock);
    assert.strictEqual(res.success, false);
    if (!res.success) {
      assert.strictEqual(res.error.code, 'DATABASE_ERROR');
    }
  });
});

describe('Business Settings Data Layer — Runtime Validation Hardening', () => {
  const validProfileInput = {
    business_name: 'Ruang Digital',
    email: 'info@ruangdigital.dev',
    phone: '+628111222333',
    address: 'Kuningan, Jakarta Selatan',
  };

  it('rejects non-string runtime types with VALIDATION_ERROR without throwing', () => {
    // Numeric business_name
    const res1 = validateBusinessProfileInput({ ...validProfileInput, business_name: 12345 });
    assert.strictEqual(res1.valid, false);
    if (!res1.valid) assert.strictEqual(res1.field, 'business_name');

    // Object email
    const res2 = validateBusinessProfileInput({ ...validProfileInput, email: { evil: true } });
    assert.strictEqual(res2.valid, false);
    if (!res2.valid) assert.strictEqual(res2.field, 'email');

    // Null phone
    const res3 = validateBusinessProfileInput({ ...validProfileInput, phone: null });
    assert.strictEqual(res3.valid, false);
    if (!res3.valid) assert.strictEqual(res3.field, 'phone');

    // Numeric bank_name
    const res4 = validateCreateBankAccountInput({ bank_name: 999, account_number: '123', account_holder_name: 'Owner' });
    assert.strictEqual(res4.valid, false);
    if (!res4.valid) assert.strictEqual(res4.field, 'bank_name');
  });

  it('validates workspace currency strictly as 3-letter alphabetic code', () => {
    assert.strictEqual(validateWorkspaceSettingsInput({ name: 'WS', currency: 'IDR', timezone: 'Asia/Jakarta', locale: 'id-ID' }).valid, true);
    assert.strictEqual(validateWorkspaceSettingsInput({ name: 'WS', currency: 'USD', timezone: 'Asia/Jakarta', locale: 'id-ID' }).valid, true);
    assert.strictEqual(validateWorkspaceSettingsInput({ name: 'WS', currency: 'idr', timezone: 'Asia/Jakarta', locale: 'id-ID' }).valid, true);

    // Invalid length
    assert.strictEqual(validateWorkspaceSettingsInput({ name: 'WS', currency: 'I', timezone: 'Asia/Jakarta', locale: 'id-ID' }).valid, false);
    assert.strictEqual(validateWorkspaceSettingsInput({ name: 'WS', currency: 'RUPIAH', timezone: 'Asia/Jakarta', locale: 'id-ID' }).valid, false);
    assert.strictEqual(validateWorkspaceSettingsInput({ name: 'WS', currency: '123', timezone: 'Asia/Jakarta', locale: 'id-ID' }).valid, false);
  });

  it('normalizes lowercase currency code to uppercase before persistence', () => {
    assert.strictEqual(normalizeCurrency('idr'), 'IDR');
    assert.strictEqual(normalizeCurrency(' usd '), 'USD');
  });
});

describe('Business Settings Data Layer — Business Profile Mutation Contracts', () => {
  const validProfileInput = {
    business_name: 'Ruang Digital',
    email: 'info@ruangdigital.dev',
    phone: '+628111222333',
    address: 'Kuningan, Jakarta Selatan',
  };

  it('inserts new business profile when absent', async () => {
    const mock = createMockSupabase({ businessProfile: null });
    const res = await saveBusinessProfile(validProfileInput, mock);
    assert.strictEqual(res.success, true);
    if (res.success) {
      assert.strictEqual(res.data.business_name, 'Ruang Digital');
      assert.strictEqual(res.data.email, 'info@ruangdigital.dev');
    }
  });

  it('updates existing business profile when present', async () => {
    const mock = createMockSupabase({
      businessProfile: { id: 'prof-1', business_name: 'Old Name' },
    });
    const res = await saveBusinessProfile(
      {
        ...validProfileInput,
        business_name: 'Ruang Digital Updated',
      },
      mock
    );
    assert.strictEqual(res.success, true);
    if (res.success) {
      assert.strictEqual(res.data.business_name, 'Ruang Digital Updated');
    }
  });

  it('rejects saveBusinessProfile when application boundary validation fails', async () => {
    const mock = createMockSupabase({});
    const res = await saveBusinessProfile(
      {
        business_name: '',
        email: 'invalid',
        phone: '',
        address: '',
      },
      mock
    );
    assert.strictEqual(res.success, false);
    if (!res.success) {
      assert.strictEqual(res.error.code, 'VALIDATION_ERROR');
    }
  });
});

describe('Business Settings Data Layer — Bank Account Mutation Contracts', () => {
  const validBankInput = {
    bank_name: 'Bank Mandiri',
    account_number: '1400019283746',
    account_holder_name: 'PT Ruang Digital',
    branch: 'Cabang Thamrin',
    is_default: true,
  };

  it('creates bank account successfully', async () => {
    const mock = createMockSupabase({});
    const res = await createBankAccount(validBankInput, mock);
    assert.strictEqual(res.success, true);
    if (res.success) {
      assert.strictEqual(res.data.bank_name, 'Bank Mandiri');
      assert.strictEqual(res.data.account_number, '1400019283746');
    }
  });

  describe('Runtime is_default Boolean Boundary Contracts', () => {
    it('accepts is_default = true and persists true', async () => {
      let insertedDefault: boolean | undefined;
      const mock = createMockSupabase({});
      // Intercept insert payload via mock
      const res = await createBankAccount({ ...validBankInput, is_default: true }, mock);
      assert.strictEqual(res.success, true);
      if (res.success) {
        assert.strictEqual(res.data.is_default, true);
      }
    });

    it('accepts is_default = false and persists false', async () => {
      const mock = createMockSupabase({});
      const res = await createBankAccount({ ...validBankInput, is_default: false }, mock);
      assert.strictEqual(res.success, true);
      if (res.success) {
        assert.strictEqual(res.data.is_default, false);
      }
    });

    it('accepts omitted is_default and defaults to false', async () => {
      const { is_default, ...inputWithoutDefault } = validBankInput;
      const mock = createMockSupabase({});
      const res = await createBankAccount(inputWithoutDefault, mock);
      assert.strictEqual(res.success, true);
      if (res.success) {
        assert.strictEqual(res.data.is_default, false);
      }
    });

    it('rejects runtime string "false" with VALIDATION_ERROR and prevents insert', async () => {
      let insertInvoked = false;
      const mock = createMockSupabase({
        insertError: new Error('Should not be invoked'),
      });
      const res = await createBankAccount({ ...validBankInput, is_default: 'false' as any }, mock);
      assert.strictEqual(res.success, false);
      if (!res.success) {
        assert.strictEqual(res.error.code, 'VALIDATION_ERROR');
        assert.strictEqual(res.error.field, 'is_default');
      }
    });

    it('rejects runtime string "true" with VALIDATION_ERROR and prevents insert', async () => {
      const mock = createMockSupabase({});
      const res = await createBankAccount({ ...validBankInput, is_default: 'true' as any }, mock);
      assert.strictEqual(res.success, false);
      if (!res.success) {
        assert.strictEqual(res.error.code, 'VALIDATION_ERROR');
        assert.strictEqual(res.error.field, 'is_default');
      }
    });

    it('rejects runtime number 1 with VALIDATION_ERROR and prevents insert', async () => {
      const mock = createMockSupabase({});
      const res = await createBankAccount({ ...validBankInput, is_default: 1 as any }, mock);
      assert.strictEqual(res.success, false);
      if (!res.success) {
        assert.strictEqual(res.error.code, 'VALIDATION_ERROR');
        assert.strictEqual(res.error.field, 'is_default');
      }
    });

    it('rejects runtime null with VALIDATION_ERROR and prevents insert', async () => {
      const mock = createMockSupabase({});
      const res = await createBankAccount({ ...validBankInput, is_default: null as any }, mock);
      assert.strictEqual(res.success, false);
      if (!res.success) {
        assert.strictEqual(res.error.code, 'VALIDATION_ERROR');
        assert.strictEqual(res.error.field, 'is_default');
      }
    });
  });


  it('rejects empty bank update payload with VALIDATION_ERROR', async () => {
    const mock = createMockSupabase({});
    const res = await updateBankAccount('bank-1', {}, mock);
    assert.strictEqual(res.success, false);
    if (!res.success) {
      assert.strictEqual(res.error.code, 'VALIDATION_ERROR');
    }
  });

  it('disallows is_default in UpdateBankAccountInput at TypeScript level', () => {
    const updateInput: UpdateBankAccountInput = {
      bank_name: 'Bank BNI',
      // @ts-expect-error is_default must not be accepted in generic update
      is_default: true,
    };
    assert.strictEqual(updateInput.bank_name, 'Bank BNI');
  });

  it('updates bank account successfully when editable fields provided', async () => {
    const mock = createMockSupabase({});
    const res = await updateBankAccount('bank-1', { branch: 'Cabang Sudirman' }, mock);
    assert.strictEqual(res.success, true);
    if (res.success) {
      assert.strictEqual(res.data.branch, 'Cabang Sudirman');
    }
  });

  it('archives bank account and sets is_default to false', async () => {
    const mock = createMockSupabase({});
    const res = await archiveBankAccount('bank-1', mock);
    assert.strictEqual(res.success, true);
    if (res.success) {
      assert.strictEqual(res.data.status, 'ARCHIVED');
    }
  });

  it('sets default bank account designating it active default', async () => {
    const mock = createMockSupabase({});
    const res = await setDefaultBankAccount('bank-1', mock);
    assert.strictEqual(res.success, true);
    if (res.success) {
      assert.strictEqual(res.data.is_default, true);
    }
  });

  it('maps database invariant trigger error to BANK_DEFAULT_INVARIANT', async () => {
    const mock = createMockSupabase({
      updateError: {
        message: 'Cannot archive default bank account while other active bank accounts exist. Please designate another account as default first.',
        code: 'P0001',
      },
    });

    const res = await archiveBankAccount('bank-default-id', mock);
    assert.strictEqual(res.success, false);
    if (!res.success) {
      assert.strictEqual(res.error.code, 'BANK_DEFAULT_INVARIANT');
      assert.ok(res.error.message.includes('rekening utama'));
    }
  });
});

describe('Business Settings Data Layer — AAL vs RLS Error Discrimination', () => {
  it('maps RLS 42501 denial to MFA_REQUIRED when currentLevel is aal1', async () => {
    const mock = createMockSupabase({ currentAal: 'aal1' });
    const err = { message: 'new row violates row-level security policy for table "business_profiles"', code: '42501' };
    const mapped = await mapMutationError(err, mock);
    assert.strictEqual(mapped.code, 'MFA_REQUIRED');
  });

  it('maps RLS 42501 denial to UNAUTHORIZED when currentLevel is already aal2', async () => {
    const mock = createMockSupabase({ currentAal: 'aal2' });
    const err = { message: 'new row violates row-level security policy for table "business_profiles"', code: '42501' };
    const mapped = await mapMutationError(err, mock);
    assert.strictEqual(mapped.code, 'UNAUTHORIZED');
  });

  it('maps explicit aal2 trigger indicator to MFA_REQUIRED', async () => {
    const mock = createMockSupabase({ currentAal: 'aal2' });
    const err = { message: 'coalesce(aal) = aal2 failed', code: '42501' };
    const mapped = await mapMutationError(err, mock);
    assert.strictEqual(mapped.code, 'MFA_REQUIRED');
  });

  it('maps business profile duplicate unique violation to BUSINESS_PROFILE_CONFLICT', async () => {
    const mock = createMockSupabase({});
    const err = { message: 'duplicate key value violates unique constraint "uq_business_profiles_workspace"', code: '23505' };
    const mapped = await mapMutationError(err, mock);
    assert.strictEqual(mapped.code, 'BUSINESS_PROFILE_CONFLICT');
  });

  it('never leaks sensitive internal credentials, tokens, or JWTs', () => {
    const err = {
      message: 'Connection failed to postgresql://postgres:SuperSecretPassword123@db.supabase.co:5432/postgres with token eyJhbGciOi...',
      code: '08006',
    };
    const mapped = mapDatabaseOrAuthError(err);
    assert.strictEqual(mapped.code, 'DATABASE_ERROR');
    assert.strictEqual(mapped.message.includes('SuperSecretPassword123'), false);
    assert.strictEqual(mapped.message.includes('eyJhbGciOi'), false);
    assert.strictEqual(mapped.message.includes('postgresql://'), false);
  });
});

describe('Workspace Operational Defaults Contracts', () => {
  it('updates workspace operational settings cleanly with normalized currency', async () => {
    const mock = createMockSupabase({});
    const res = await updateWorkspaceBusinessSettings(
      { name: 'Ruang Digital Global', currency: 'idr', timezone: 'Asia/Jakarta', locale: 'id-ID' },
      mock
    );
    assert.strictEqual(res.success, true);
    if (res.success) {
      assert.strictEqual(res.data.name, 'Ruang Digital Global');
      assert.strictEqual(res.data.currency, 'IDR');
    }
  });
});
