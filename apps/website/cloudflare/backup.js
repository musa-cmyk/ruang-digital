/**
 * What the backup Worker does. Each run does one small piece, because a run on the free plan may not compute long:
 * the database first, then a trial restore of that same file, then the files that changed since last week.
 * Keys in STORE: data/<night>.json, berkas/<fingerprint> (one copy, however many names), daftar/<week>.json (which file was where), catatan (what was done).
 */
const NIGHTS = 30, WEEKS = 4, BATCH = 24, FULL = 850_000_000, LARGEST = 26_214_400;

const jakarta = (now) => new Date(now.getTime() + 7 * 3_600_000);
export const night = (now) => jakarta(now).toISOString().slice(0, 10);
/** The Sunday this week began. */
export const week = (now) => { const day = jakarta(now); return new Date(day.getTime() - day.getUTCDay() * 86_400_000).toISOString().slice(0, 10); };
const spoken = (day) => new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const megabytes = (bytes) => `${Math.round(bytes / 1_000_000)} MB`;

async function keys(store, prefix) {
  const found = [];
  for (let cursor; ;) { const page = await store.list({ prefix, cursor }); found.push(...page.keys.map((key) => key.name)); if (page.list_complete) return found; cursor = page.cursor; }
}
/** Old ones go only after a new one was written, so a backup that stops working never empties the store. */
async function keepNewest(store, prefix, count) { for (const old of (await keys(store, prefix)).sort().slice(0, -count)) await store.delete(old); }
async function good(answer, what) { if (!answer.ok) { await answer.body?.cancel(); throw new Error(`${what}_${answer.status}`); } return answer; }

async function saveData(env, tonight, at) {
  const text = await (await good(await env.SITE.data(), 'data')).text();
  const rows = Number(/^\{"aplikasi":"Ruang Digital".{0,120}?"baris":(\d+)/.exec(text.slice(0, 300))?.[1] ?? 0);
  if (!rows || !text.trimEnd().endsWith('"selesai":true}')) throw new Error('data_incomplete');
  await env.STORE.put(`data/${tonight}.json`, text);
  await keepNewest(env.STORE, 'data/', NIGHTS);
  return { night: tonight, at, rows, size: text.length };
}

async function tryData(env, tonight) {
  const kept = await env.STORE.get(`data/${tonight}.json`, 'stream');
  if (!kept) throw new Error('trial_no_file');
  const result = await (await good(await env.SITE.tryOut(kept), 'trial')).json();
  if (result.status !== 'OK') throw new Error(`trial_different_${(result.salah ?? []).slice(0, 5).join('_')}`);
  return { night: tonight, tables: result.tabel, rows: result.baris };
}

/** Copies the files that are not in the store yet. Returns what is left, or the week's record when nothing is. */
async function saveFiles(env, sunday, at) {
  const files = await (await good(await env.SITE.files(), 'files')).json();
  const have = new Set(await keys(env.STORE, 'berkas/'));
  const missing = new Map(files.filter((file) => !have.has(`berkas/${file.e}`)).map((file) => [file.e, file]));
  const size = [...new Map(files.map((file) => [file.e, file.s])).values()].reduce((sum, one) => sum + one, 0);
  if (size > FULL) throw new Error('files_store_full');
  let failed = 0, done = 0;
  for (const file of [...missing.values()].slice(0, BATCH)) {
    try {
      if (file.s > LARGEST) throw new Error('too_large');
      const answer = await good(await env.SITE.file(file.b, file.n), 'file');
      // Changed since the list was made: the next run sees the new one.
      if (answer.headers.get('etag')?.replace(/^W\/|"/g, '') !== file.e) { await answer.body?.cancel(); throw new Error('changed'); }
      await env.STORE.put(`berkas/${file.e}`, answer.body, { metadata: { size: file.s } });
      done += 1;
    } catch (error) { failed += 1; console.error('backup_file', error instanceof Error ? error.message : 'unknown'); }
  }
  const left = missing.size - done;
  if (failed && !done) throw new Error(`files_stuck_${left}`);
  if (left) return { left };
  await env.STORE.put(`daftar/${sunday}.json`, JSON.stringify({ dibuat: at, berkas: files }));
  await keepNewest(env.STORE, 'daftar/', WEEKS);
  return { left: 0, week: sunday, at, count: files.length, size };
}

/** Removes copies that none of the kept lists mention any more. */
async function tidy(env) {
  const named = new Set();
  for (const list of await keys(env.STORE, 'daftar/')) for (const file of (await env.STORE.get(list, 'json'))?.berkas ?? []) named.add(`berkas/${file.e}`);
  if (!named.size) return;
  for (const old of (await keys(env.STORE, 'berkas/')).filter((key) => !named.has(key)).slice(0, 40)) await env.STORE.delete(old);
}

/** Only when the key "pulihkan" was set by hand: {"daftar":"2027-01-03","wadah":"boxqu","ke":"boxqu"}. Puts lost files back and leaves the ones that are there. */
async function putBack(env, job) {
  const files = ((await env.STORE.get(`daftar/${job.daftar}.json`, 'json'))?.berkas ?? []).filter((file) => file.b === job.wadah && (!job.nama || job.nama.includes(file.n)));
  let at = job.mulai ?? 0, back = job.kembali ?? 0, there = job.sudah_ada ?? 0; const failed = job.gagal ?? [];
  for (const file of files.slice(at, at + BATCH)) {
    at += 1;
    const kept = await env.STORE.get(`berkas/${file.e}`, 'arrayBuffer');
    const answer = kept && await env.SITE.put(job.ke, file.n, kept, file.t, file.c);
    const text = answer ? await answer.text() : '';
    if (answer?.ok) back += 1; else if (/Duplicate|already exists/i.test(text)) there += 1; else failed.push(file.n);
  }
  const report = { ...job, mulai: at, kembali: back, sudah_ada: there, gagal: failed };
  if (at < files.length) return env.STORE.put('pulihkan', JSON.stringify(report));
  await env.STORE.delete('pulihkan');
  await env.STORE.put('pulihkan-selesai', JSON.stringify(report));
}

/** One run. `now` is when it was planned. It sends nothing at night: the morning message tells how it went. */
export async function step(env, now) {
  const tonight = night(now), sunday = week(now), at = now.toISOString();
  const note = (await env.STORE.get('catatan', 'json')) ?? {};
  const save = (changes) => env.STORE.put('catatan', JSON.stringify(Object.assign(note, changes)));
  try {
    const job = await env.STORE.get('pulihkan', 'json');
    if (job) await putBack(env, job);
    else if (note.data?.night !== tonight) await save({ data: await saveData(env, tonight, at), trouble: null });
    else if (note.trial?.night !== tonight) await save({ trial: await tryData(env, tonight), trouble: null });
    else if (note.files?.week !== sunday) { const files = await saveFiles(env, sunday, at); await save(files.left ? { left: files.left, trouble: null } : { files, left: 0, trouble: null }); }
    else if (note.tidied !== sunday) { await tidy(env); await save({ tidied: sunday, trouble: null }); }
  } catch (error) {
    const trouble = error instanceof Error ? error.message.slice(0, 120) : 'unknown';
    console.error('backup_failed', trouble);
    if (note.trouble !== trouble) await save({ trouble });
  }
}

/** For the morning message, which another Worker sends, so it also notices when the backup Worker did not run at all. Says nothing on a good day, except on Sunday. */
export function backupText(note, now) {
  const tonight = night(now), sunday = week(now), lines = [];
  if (!note) return 'Cadangan data: statusnya tidak terbaca. Sampaikan ke Claude.';
  if (note.data?.night !== tonight) lines.push(`Cadangan data semalam gagal. Yang terakhir: ${note.data ? spoken(note.data.night) : 'belum ada'}.`);
  else if (note.trial?.night !== tonight) lines.push('Data semalam sudah dicadangkan, tetapi uji pulihnya gagal.');
  // A large batch of new files may take a few nights, so it is only mentioned from Tuesday on.
  if (note.files?.week !== sunday && jakarta(now).getUTCDay() >= 2) lines.push(`Cadangan berkas minggu ini belum selesai${note.left ? `, tersisa ${note.left} berkas` : ''}.`);
  if (lines.length) return `${lines.join('\n')}\nSampaikan ke Claude${note.trouble ? ` (kode: ${note.trouble})` : ''}.`;
  return tonight === sunday && note.files?.week === sunday ? `Cadangan aman. Data: ${note.data.rows} baris, uji pulihnya cocok semua. Berkas: ${note.files.count}, ${megabytes(note.files.size)}.` : null;
}
