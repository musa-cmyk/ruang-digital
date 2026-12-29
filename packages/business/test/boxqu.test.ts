import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxKeyPrice, nextBoxCode, readBoxFile } from '../src/boxqu';

test('file names tell which item they belong to', () => {
  assert.deepEqual(readBoxFile('W-5 Rumah Makan.zip', 'LAINNYA', []), { code: 'W-5', title: 'Rumah makan', kind: 'TEMPLATE', extension: 'zip' });
  assert.deepEqual(readBoxFile('j-7_jurnal_syukur.PDF', 'JURNAL', []), { code: 'J-7', title: 'jurnal syukur', kind: 'JURNAL', extension: 'pdf' });
  assert.equal(readBoxFile('Lembar warna.pdf', 'JURNAL', ['J-7'])?.code, 'J-8');
  assert.equal(readBoxFile('tanpa-akhiran', 'JURNAL', []), null);
  assert.ok(Number(nextBoxCode('TEMPLATE', []).slice(2)) > 32);
});
test('a key never costs more than the bigger package', () => {
  assert.deepEqual([0, 1, 4, 5, 17, 18, 34].map(boxKeyPrice), [0, 20_000, 80_000, 99_000, 99_000, 149_000, 149_000]);
});
