import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { backupText, night, step, week } from '../cloudflare/backup.js';

// 2 January 2027 is a Saturday in Jakarta; its week began on Sunday 27 December.
const at = (day, minute = 0) => new Date(`${day}T19:${String(minute).padStart(2, '0')}:00Z`);
let kv, files, deleted, env, broken, returned;
const GOOD = '{"aplikasi":"Ruang Digital","versi":1,"dibuat":"2027-01-01T19:00:00+00:00","baris":288,"isi":{},"selesai":true}';
beforeEach(() => {
  kv = new Map(); deleted = []; broken = {}; returned = [];
  files = Array.from({ length: 30 }, (_, n) => ({ b: 'boxqu', n: `f ${n}.zip`, e: `e${n}`, s: 10, t: 'application/zip', c: 'max-age=3600' }));
  env = {
    STORE: {
      get: async (key, type) => { const value = kv.get(key); return value === undefined ? null : type === 'json' ? JSON.parse(value) : type === 'stream' ? new Response(value).body : value; },
      put: async (key, value) => { kv.set(key, typeof value === 'string' ? value : await new Response(value).text()); },
      delete: async (key) => { kv.delete(key); deleted.push(key); },
      // Pages of ten, so reading on is tested too.
      list: async ({ prefix, cursor }) => { const all = [...kv.keys()].filter((key) => key.startsWith(prefix)).sort(), from = Number(cursor ?? 0); return { keys: all.slice(from, from + 10).map((name) => ({ name })), list_complete: from + 10 >= all.length, cursor: String(from + 10) }; },
    },
    SITE: {
      data: async () => new Response(broken.data ?? GOOD, { status: broken.dataStatus ?? 200 }),
      files: async () => Response.json(files),
      file: async (bucket, name) => { const file = files.find((one) => one.n === name); return broken.file ? new Response('', { status: 500 }) : new Response(`isi ${name}`, { headers: { etag: `"${broken.changed === name ? 'lain' : file.e}"` } }); },
      tryOut: async (body) => { assert.equal(await new Response(body).text(), kv.get(`data/${night(at('2027-01-01'))}.json`) ?? GOOD); return Response.json(broken.trial ?? { status: 'OK', tabel: 46, baris: 288 }); },
      put: async (bucket, name, body, type, cache) => { if (name === 'f 1.zip') return new Response('{"statusCode":"409","error":"Duplicate"}', { status: 400 }); returned.push([bucket, name, body, type, cache]); return new Response('{}'); },
    },
  };
});
const morning = (day = '2027-01-01') => backupText(note(), new Date(`${day}T23:02:00Z`));
const note = () => JSON.parse(kv.get('catatan'));
const night1 = async () => { for (let minute = 0; minute < 60; minute += 5) await step(env, at('2027-01-01', minute)); };

test('a night in Jakarta, and the Sunday before it', () => {
  assert.equal(night(at('2027-01-01')), '2027-01-02'); assert.equal(week(at('2027-01-01')), '2026-12-27');
  assert.equal(week(at('2027-01-02')), '2027-01-03'); assert.equal(week(at('2027-01-03')), '2027-01-03');
});
test('one night: data, trial, files, and a quiet morning', async () => {
  await night1();
  assert.equal(kv.get('data/2027-01-02.json'), GOOD); assert.equal(note().trial.tables, 46);
  assert.equal([...kv.keys()].filter((key) => key.startsWith('berkas/')).length, 30); assert.equal(kv.get('berkas/e7'), 'isi f 7.zip');
  assert.equal(JSON.parse(kv.get('daftar/2026-12-27.json')).berkas.length, 30);
  assert.equal(morning(), null); assert.equal(note().files.count, 30);
});
test('the same content under two names is kept once, and next week only new files are copied', async () => {
  files[1] = { ...files[1], e: 'e0' }; await night1();
  assert.equal([...kv.keys()].filter((key) => key.startsWith('berkas/')).length, 29);
  files.push({ ...files[0], n: 'baru.zip', e: 'baru' }); let asked = 0; const file = env.SITE.file; env.SITE.file = (...a) => { asked += 1; return file(...a); };
  env.SITE.tryOut = async () => Response.json({ status: 'OK', tabel: 1, baris: 1 });
  for (let minute = 0; minute < 60; minute += 5) await step(env, at('2027-01-02', minute));
  assert.equal(asked, 1); assert.match(morning('2027-01-02'), /^Cadangan aman. Data: 288 baris.* Berkas: 31/);
});
test('a failed night is tried again, and told in the morning', async () => {
  broken.dataStatus = 500; await night1();
  assert.match(morning(), /semalam gagal. Yang terakhir: belum ada[^]*data_500/); assert.equal(kv.has('data/2027-01-02.json'), false);
  broken.dataStatus = 200; await night1(); assert.equal(note().data.rows, 288); assert.equal(morning(), null);
});
test('a file that was cut off or empty never counts as a backup', async () => {
  for (const text of [GOOD.slice(0, -3), '[]', GOOD.replace('288', '0')]) { broken.data = text; await step(env, at('2027-01-01')); assert.equal(kv.has('data/2027-01-02.json'), false); }
});
test('a trial that does not match is told', async () => {
  broken.trial = { status: 'BROKEN', salah: ['public.clients'] }; await night1();
  assert.match(morning(), /uji pulihnya gagal[^]*public.clients/);
});
test('old nights go only after a new one is written', async () => {
  for (let n = 1; n <= 30; n += 1) kv.set(`data/2026-11-${String(n).padStart(2, '0')}.json`, 'x');
  broken.dataStatus = 500; await step(env, at('2027-01-01')); assert.equal(deleted.length, 0);
  broken.dataStatus = 200; await step(env, at('2027-01-01', 5)); assert.deepEqual(deleted, ['data/2026-11-01.json']);
});
test('a file that changed or fails does not stop the others, and the list waits for it', async () => {
  broken.changed = 'f 3.zip'; await night1();
  assert.equal(kv.has('berkas/e3'), false); assert.equal(kv.has('daftar/2026-12-27.json'), false); assert.equal(note().left, 1);
  assert.match(morning(), /berkas minggu ini belum selesai, tersisa 1/);
});
test('copies nobody names any more are removed, the others stay', async () => {
  kv.set('berkas/yatim', 'x'); await night1(); assert.deepEqual(deleted, ['berkas/yatim']);
});
test('lost files go back with their kind, the ones that are there stay', async () => {
  await night1(); kv.set('pulihkan', JSON.stringify({ daftar: '2026-12-27', wadah: 'boxqu', ke: 'boxqu' }));
  await step(env, at('2027-01-05')); await step(env, at('2027-01-05', 5));
  const report = JSON.parse(kv.get('pulihkan-selesai'));
  assert.deepEqual([report.kembali, report.sudah_ada, report.gagal.length, kv.has('pulihkan')], [29, 1, 0, false]);
  assert.deepEqual(returned[0], ['boxqu', 'f 0.zip', 'isi f 0.zip', 'application/zip', 'max-age=3600']);
});
test('the morning message warns when the backup Worker did not run or does not answer', () => {
  const now = new Date('2027-01-02T23:02:00Z');
  assert.match(backupText({ data: { night: '2027-01-02' } }, now), /semalam gagal. Yang terakhir: Sabtu, 2 Januari/); assert.match(backupText(null, now), /tidak terbaca/);
});
