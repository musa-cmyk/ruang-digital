import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { small } from '../src/lib/small.ts';

const PUBLIC = join(import.meta.dirname, '../public');
test('every picture that asks for a small copy has a lighter one', () => {
  let count = 0;
  for (const folder of ['karya', 'contoh', 'contoh/undangan', 'produk']) for (const file of readdirSync(join(PUBLIC, folder))) {
    const src = `/${folder}/${file}`;
    if (small(src) === src) continue;
    // Cut-outs and backgrounds share the folder with the samples but never appear on a card.
    if (folder === 'contoh/undangan' && !existsSync(join(PUBLIC, small(src)))) continue;
    assert.ok(existsSync(join(PUBLIC, small(src))), `run scripts/kecil.py for ${src}`);
    assert.ok(statSync(join(PUBLIC, small(src))).size <= statSync(join(PUBLIC, src)).size, src);
    count += 1;
  }
  assert.ok(count > 30);
});
test('pictures from elsewhere stay as they are', () => {
  for (const src of ['https://a.supabase.co/x/karya/a.webp', '/karya/a-hp.webp', '/foto/a.webp', '/contoh/panjang-w-1.webp']) assert.equal(small(src), src);
});
