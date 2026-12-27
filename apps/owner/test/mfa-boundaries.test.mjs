import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire, Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import ts from 'typescript';

// Execute the real middleware and authorization code with inert Supabase boundaries.
// No credentials, JWTs, OTPs, or database writes are used by these tests.
function load(relativePath, overrides = {}) {
  const filename = fileURLToPath(new URL(relativePath, import.meta.url));
  const compiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = new Module(filename);
  const localRequire = createRequire(filename);
  mod.require = (name) => name in overrides ? overrides[name] : localRequire(name);
  mod._compile(compiled, filename);
  return mod.exports;
}

const policy = load('../src/lib/supabase/mfa-policy.ts');
const remember = load('../src/lib/supabase/remember.ts');
const context = load('../src/lib/supabase/owner-context.ts');
const { installUnsavedNavigationGuard } = load('../src/lib/sales/unsaved-navigation.ts');
const errors = load('../src/lib/crm/errors.ts');
const { getAuthorizedWorkspace } = load('../src/lib/crm/auth.ts', {
  '../supabase/mfa-policy': policy,
  './errors': errors,
});
const { NextRequest } = createRequire(import.meta.url)('next/server');
const owner = { role: 'OWNER', status: 'ACTIVE', workspace_id: 'workspace-fixture', mfa_required: true };

function client({ user = { id: 'owner-fixture' }, profile = owner, levels = { currentLevel: 'aal2', nextLevel: 'aal2' }, aalError = null, profileError = null, userError = null, throwAal = false } = {}) {
  const calls = { tables: [], signedOut: false, aal: 0, rpc: [] };
  return {
    calls,
    async rpc(name) {
      calls.rpc.push(name);
      assert.equal(name, 'get_owner_auth_context');
      return { data: profile, error: profileError };
    },
    auth: {
      async getUser() { return { data: { user }, error: userError }; },
      async signOut() { calls.signedOut = true; return { error: null }; },
      mfa: {
        async getAuthenticatorAssuranceLevel() {
          calls.aal++;
          if (throwAal) throw new Error('MFA lookup unavailable');
          return { data: levels, error: aalError };
        },
      },
    },
    from(table) {
      calls.tables.push(table);
      assert.equal(table, 'user_profiles', 'No business table access before authorization');
      const query = {
        select() { return query; }, eq() { return query; },
        async maybeSingle() { return { data: profile, error: profileError }; },
      };
      return query;
    },
  };
}

async function route(path, options = {}, configured = true) {
  const supabase = client(options);
  const { updateSession } = load('../src/lib/supabase/middleware.ts', {
    './mfa-policy': policy,
    './owner-context': context,
    './remember': remember,
    '../env': { isSupabaseConfigured: () => configured, getSupabaseEnv: () => ({ url: 'https://example.supabase.co', anonKey: 'public-fixture' }) },
    '@supabase/ssr': {
      createServerClient(_url, _key, { cookies }) {
        const getUser = supabase.auth.getUser;
        supabase.auth.getUser = async () => {
          cookies.setAll([{ name: 'refresh-fixture', value: 'non-secret-fixture', options: { path: '/', httpOnly: true } }]);
          return getUser();
        };
        return supabase;
      },
    },
  });
  return { response: await updateSession(new NextRequest(`https://owner.example${path}`)), supabase };
}

function destination(response) { return response.headers.get('location') && new URL(response.headers.get('location')).pathname; }

test('minimal OWNER bootstrap fails closed for RPC failure, malformed context and absent workspace', async () => {
  for (const profile of [null, [], { ...owner, workspace_id: null }, { ...owner, workspace_id: '' }, { ...owner, role: 'STAFF' }]) {
    assert.equal(await context.getOwnerLoginContext(client({ profile })), null);
  }
  assert.equal(await context.getOwnerLoginContext(client({ profileError: new Error('RPC unavailable') })), null);
  assert.deepEqual(await context.getOwnerLoginContext(client()), owner);
});

test('unsaved navigation guard protects reload/sidebar, honors cancellation and removes listeners after save', () => {
  const browser = new EventTarget();
  const documentTarget = new EventTarget();
  const previousElement = globalThis.Element;
  class FixtureLink extends EventTarget {
    closest() { return this; }
    getAttribute() { return '/crm/clients'; }
  }
  globalThis.Element = FixtureLink;
  try {
    let confirmCount = 0;
    browser.confirm = () => { confirmCount++; return false; };
    const cleanup = installUnsavedNavigationGuard(browser, documentTarget);
    const reload = new Event('beforeunload', { cancelable: true });
    browser.dispatchEvent(reload);
    assert.equal(reload.defaultPrevented, true);
    const click = new Event('click', { cancelable: true });
    Object.defineProperty(click, 'target', { value: new FixtureLink() });
    documentTarget.dispatchEvent(click);
    assert.equal(click.defaultPrevented, true);
    assert.equal(confirmCount, 1);
    browser.confirm = () => true;
    const acceptedClick = new Event('click', { cancelable: true });
    Object.defineProperty(acceptedClick, 'target', { value: new FixtureLink() });
    documentTarget.dispatchEvent(acceptedClick);
    assert.equal(acceptedClick.defaultPrevented, false);
    cleanup();
    const cleanReload = new Event('beforeunload', { cancelable: true });
    browser.dispatchEvent(cleanReload);
    assert.equal(cleanReload.defaultPrevented, false);
  } finally {
    globalThis.Element = previousElement;
  }
});

test('anonymous requests cannot enter challenge, enrollment or business routes', async () => {
  for (const path of ['/dashboard', '/sales/quotations', '/mfa', '/mfa/enroll']) {
    assert.equal(destination((await route(path, { user: null })).response), '/login');
  }
  assert.equal((await route('/login', { user: null })).response.status, 200);
});

test('unconfigured middleware fails closed on private routes', async () => {
  assert.equal(destination((await route('/dashboard', {}, false)).response), '/login');
  assert.equal((await route('/login', {}, false)).response.status, 200);
});

test('inactive and non-OWNER sessions are terminated before MFA access', async () => {
  for (const profile of [{ ...owner, status: 'INACTIVE' }, { ...owner, role: 'STAFF' }, null]) {
    const { response, supabase } = await route('/mfa/enroll', { profile });
    assert.equal(destination(response), '/login');
    assert.equal(supabase.calls.signedOut, true);
    assert.equal(supabase.calls.aal, 0);
  }
});

test('AAL1 without a verified factor admits only the exact enrollment route', async () => {
  const levels = { currentLevel: 'aal1', nextLevel: 'aal1' };
  for (const path of ['/login', '/dashboard', '/settings', '/mfa', '/mfa/enroll/nested', '/sales/quotations']) {
    assert.equal(destination((await route(path, { levels })).response), '/mfa/enroll');
  }
  assert.equal((await route('/mfa/enroll', { levels })).response.status, 200);
});

test('AAL1 with a verified factor admits only the exact challenge route', async () => {
  const levels = { currentLevel: 'aal1', nextLevel: 'aal2' };
  for (const path of ['/login', '/dashboard', '/settings', '/mfa/enroll']) {
    assert.equal(destination((await route(path, { levels })).response), '/mfa');
  }
  assert.equal((await route('/mfa', { levels })).response.status, 200);
});

test('AAL2 OWNER can access business pages and leaves auth-only pages', async () => {
  assert.equal((await route('/dashboard')).response.status, 200);
  for (const path of ['/login', '/mfa', '/mfa/enroll']) {
    assert.equal(destination((await route(path)).response), '/dashboard');
  }
});

test('failed/missing AAL lookup and a revoked last factor cannot grant business access', async () => {
  for (const options of [{ levels: null }, { aalError: new Error('Unavailable') }, { levels: { currentLevel: 'aal2', nextLevel: 'aal1' } }]) {
    assert.notEqual(destination((await route('/dashboard', options)).response), '/dashboard');
    assert.equal((await route('/dashboard', options)).response.status, 307);
  }
});

test('session refresh cookies survive the MFA redirect', async () => {
  const { response } = await route('/dashboard', { levels: { currentLevel: 'aal1', nextLevel: 'aal1' } });
  assert.equal(response.cookies.get('refresh-fixture')?.value, 'non-secret-fixture');
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
});

test('CRM workspace boundary rejects AAL1, missing/failed AAL and thrown MFA errors', async () => {
  for (const options of [{ levels: { currentLevel: 'aal1', nextLevel: 'aal1' } }, { levels: { currentLevel: 'aal1', nextLevel: 'aal2' } }, { levels: null }, { aalError: new Error('Unavailable') }, { throwAal: true }]) {
    const result = await getAuthorizedWorkspace(client(options));
    assert.equal(result.success, false);
    assert.equal(result.error.code, 'UNAUTHORIZED');
  }
});

test('CRM workspace boundary preserves active OWNER and workspace checks', async () => {
  for (const profile of [null, { ...owner, role: 'STAFF' }, { ...owner, status: 'INACTIVE' }]) {
    assert.equal((await getAuthorizedWorkspace(client({ profile }))).success, false);
  }
  assert.deepEqual(await getAuthorizedWorkspace(client()), { success: true, data: { userId: 'owner-fixture', workspaceId: 'workspace-fixture' } });
});

test('MFA policy never treats an unavailable or stale assurance result as AAL2', async () => {
  assert.equal(await policy.hasRequiredOwnerMfa(client()), true);
  assert.equal(await policy.hasRequiredOwnerMfa(client({ levels: { currentLevel: 'aal2', nextLevel: 'aal1' } })), false);
  assert.equal(await policy.hasRequiredOwnerMfa(client({ levels: null })), false);
});

test('with the sign-in code switched off an AAL1 OWNER gets in, anything unclear still asks for it', async () => {
  const levels = { currentLevel: 'aal1', nextLevel: 'aal2' };
  const off = { ...owner, mfa_required: false };
  assert.equal((await route('/dashboard', { levels, profile: off })).response.status, 200);
  assert.equal(destination((await route('/login', { levels, profile: off })).response), '/dashboard');
  assert.equal((await route('/mfa', { levels, profile: off })).response.status, 200);
  assert.equal((await getAuthorizedWorkspace(client({ levels, profile: off }))).success, true);
  for (const mfa_required of [undefined, null, 'false', 0]) {
    assert.equal(destination((await route('/dashboard', { levels, profile: { ...owner, mfa_required } })).response), '/mfa');
    assert.equal((await getAuthorizedWorkspace(client({ levels, profile: { ...owner, mfa_required } }))).success, false);
  }
  assert.equal(destination((await route('/dashboard', { levels, profile: { ...off, status: 'INACTIVE' } })).response), '/login');
});
