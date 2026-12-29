import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { boxKeyPrice, nextBoxCode, openParcel, readBoxFile } from '../src/boxqu';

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
test('a zip of zips is opened, a normal zip is left alone', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'box-'));
  const zip = (out: string, method: string, files: string[]) => execFileSync('python3', ['-c', `import sys,zipfile\nwith zipfile.ZipFile(sys.argv[1],'w',getattr(zipfile,sys.argv[2])) as z:\n for f in sys.argv[3:]: z.write(f,'isi/'+f)`, out, method, ...files], { cwd: dir });
  writeFileSync(join(dir, 'index.html'), 'halo '.repeat(500));
  zip('W-5 Rumah Makan.zip', 'ZIP_DEFLATED', ['index.html']); zip('W-6 Toko Roti.zip', 'ZIP_STORED', ['index.html']);
  const load = (name: string) => new File([readFileSync(join(dir, name))], name);
  for (const method of ['ZIP_DEFLATED', 'ZIP_STORED']) {
    zip('semua.zip', method, ['W-5 Rumah Makan.zip', 'W-6 Toko Roti.zip', 'index.html']);
    const opened = await openParcel(load('semua.zip'));
    assert.deepEqual(opened.map((file) => file.name), ['W-5 Rumah Makan.zip', 'W-6 Toko Roti.zip']);
    for (const file of opened) assert.deepEqual(Buffer.from(await file.arrayBuffer()), readFileSync(join(dir, file.name)));
  }
  assert.deepEqual((await openParcel(load('W-5 Rumah Makan.zip'))).map((file) => file.name), ['W-5 Rumah Makan.zip']);
  assert.equal((await openParcel(new File(['bukan zip'], 'rusak.zip')))[0]!.name, 'rusak.zip');
});
