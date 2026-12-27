import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { finished, nextSchedule, revisionsUsed } from '../kinds.ts';

test('the next date keeps the rhythm and is always ahead', () => {
  assert.equal(nextSchedule('2026-12-28', 'MONTHLY', '2026-12-28'), '2027-01-28');
  assert.equal(nextSchedule('2026-12-31', 'QUARTERLY', '2027-01-02'), '2027-03-31');
  assert.equal(nextSchedule('2027-01-31', 'MONTHLY', '2027-01-31'), '2027-02-28');
  assert.equal(nextSchedule('2026-01-05', 'MONTHLY', '2026-12-28'), '2027-01-05');
  assert.equal(nextSchedule('2024-02-29', 'YEARLY', '2024-03-01'), '2025-02-28');
  assert.equal(nextSchedule('2026-12-28', 'ONCE', '2026-12-28'), null);
});

test('finishing keeps dates valid', () => {
  const record = (part) => ({ start_date: null, end_date: null, category: null, status: 'OPEN', ...part });
  assert.deepEqual(finished(record({ kind: 'MAINTENANCE', category: 'MONTHLY', end_date: '2027-01-10' }), '2026-12-28'), { status: 'ACTIVE', start_date: '2026-12-28', end_date: '2027-02-10' });
  assert.deepEqual(finished(record({ kind: 'MAINTENANCE', category: 'ONCE', end_date: '2026-12-20' }), '2026-12-28'), { status: 'STOPPED', start_date: '2026-12-28', end_date: null });
  assert.deepEqual(finished(record({ kind: 'INCIDENT', start_date: '2026-12-20' }), '2026-12-28'), { status: 'DONE', start_date: '2026-12-20', end_date: '2026-12-28' });
  assert.equal(finished(record({ kind: 'REQUEST', end_date: '2026-12-01' }), '2026-12-28').status, 'DONE');
});

test('only real revisions use the quota', () => {
  const row = (category, status, project_id = 'p') => ({ kind: 'REQUEST', category, status, project_id });
  assert.equal(revisionsUsed([row('REVISION', 'DONE'), row('REVISION', 'OPEN'), row('REVISION', 'REJECTED'), row('BUG', 'DONE'), row('REVISION', 'DONE', 'q')], 'p'), 2);
});
