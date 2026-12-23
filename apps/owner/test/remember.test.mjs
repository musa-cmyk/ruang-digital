import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { authCookieOptions, isRemembered, rememberCookie } from '../src/lib/supabase/remember.ts';

const options = { path: '/', sameSite: 'lax', maxAge: 34560000 };

test('remembered devices keep the cookie lifetime, others end with the browser', () => {
  assert.deepEqual(authCookieOptions(options, true), options);
  assert.deepEqual(authCookieOptions(options, false), { path: '/', sameSite: 'lax' });
});

test('sign-out deletion keeps maxAge 0 so the cookie is really removed', () => {
  assert.equal(authCookieOptions({ ...options, maxAge: 0 }, false).maxAge, 0);
});

test('flag parsing and serialization', () => {
  assert.equal(isRemembered(undefined), true);
  assert.equal(isRemembered('0'), false);
  assert.match(rememberCookie(true, true), /^rd-remember=1; .*Max-Age=\d+; Secure$/);
  assert.doesNotMatch(rememberCookie(false, true), /Max-Age/);
});
