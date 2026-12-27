import { test } from 'node:test';
import assert from 'node:assert/strict';
import { qrisChecksum, readQris } from '../src/qris.ts';

const tag = (id: string, value: string) => id + String(value.length).padStart(2, '0') + value;
const code = (change: Record<string, string | null> = {}) => {
  const parts: Record<string, string | null> = { '00': '01', '01': '11', '26': tag('00', 'ID.CONTOH.WWW') + tag('01', '000000000000000000'), '51': tag('00', 'ID.CO.QRIS.WWW') + tag('02', 'ID0000000000000'), '52': '8999', '53': '360', '58': 'ID', '59': 'Toko Contoh, Service', '60': 'Boyolali', ...change };
  const body = Object.keys(parts).sort().filter((id) => parts[id] !== null).map((id) => tag(id, parts[id]!)).join('') + '6304';
  return body + qrisChecksum(body);
};

test('the checksum matches the published example', () => assert.equal(qrisChecksum('123456789'), '29B1'));
test('a reusable code gives the full merchant name', () => assert.deepEqual(readQris(` ${code()}\n`), { name: 'Toko Contoh, Service', city: 'Boyolali' }));
test('a damaged, one-time, foreign or different code is refused', () => {
  assert.equal(readQris(code().replace('Toko', 'Tuko')), null);
  for (const change of [{ '01': '12' }, { '54': '10000' }, { '58': 'SG' }, { '53': '702' }, { '51': null }, { '59': null }]) assert.equal(readQris(code(change)), null);
  for (const text of ['', 'https://contoh.id', '000201', 'x'.repeat(600)]) assert.equal(readQris(text), null);
});
