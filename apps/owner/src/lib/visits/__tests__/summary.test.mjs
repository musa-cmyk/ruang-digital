import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { summarizeVisits } from '../summary.ts';

test('days without visitors are zero, works and pages are separated', () => {
  const s = summarizeVisits([{ day: '2026-12-27', path: '*', visitors: 4 }, { day: '2026-12-25', path: '*', visitors: 3 }, { day: '2026-12-27', path: '/', visitors: 4 }, { day: '2026-12-25', path: '/', visitors: 1 }, { day: '2026-12-27', path: '/portfolio/jaitke', visitors: 2 }, { day: '2026-12-27', path: 'klik/jaitke', visitors: 1 }, { day: '2026-01-01', path: '/', visitors: 99 }], '2026-12-27', 7);
  assert.deepEqual(s.values, [0, 0, 0, 0, 3, 0, 4]);
  assert.equal(s.today, 4); assert.equal(s.average, 7 / 3); // counting began on the 25th
  assert.deepEqual(s.works, [{ slug: 'jaitke', page: 2, opened: 1 }]);
  assert.deepEqual(s.pages, [{ path: '/', visitors: 5 }]);
});
