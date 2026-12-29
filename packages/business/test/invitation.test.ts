import assert from 'node:assert/strict';
import test from 'node:test';
import { occasionOf, modelsOf, sampleOf, honored, freeModel, rsvpLink, calendarLink, emptyInvitation, firstEvent, guestFrom, guestLink, hours, INVITATION_MODELS, INVITATION_PLANS, PLAN_FEATURES, invitationSlug, mapLink, readInvitation, rsvpNumber, safeMap, SAMPLE_INVITATION, shownModel, startsAt } from '../src/invitation.ts';

const sample = () => structuredClone(SAMPLE_INVITATION);
test('a complete invitation passes, an empty one names the first field', () => {
  assert.equal(readInvitation(sample()).valid, true);
  const empty = readInvitation(emptyInvitation());
  assert.ok(!empty.valid && empty.field === 'nick1');
  assert.equal(readInvitation(null).valid, false);
});
test('dates, times and links are checked', () => {
  const problem = (change: object) => { const data = sample(); Object.assign(data.events[0]!, change); const read = readInvitation(data); return read.valid ? null : read.field; };
  assert.equal(problem({ date: '2027-02-31' }), 'events.0.date');
  assert.equal(problem({ start: '25:00' }), 'events.0.start');
  assert.equal(problem({ map: 'https://contoh.com/maps' }), 'events.0.map');
  assert.equal(problem({ address: 'Lihat www.contoh.com' }), 'events.0.address');
  assert.equal(problem({ end: '' }), null);
});
test('names with titles and dots are not taken for a website', () => {
  const data = sample();
  data.full1 = 'Ayu Larasati, S.Pd., M.Pd.I.'; data.full2 = 'dr. Bima Prakoso, Sp.A.'; data.events[0]!.address = 'Jl. Raya No.1, RT.02/RW.03, Kec.Nogosari';
  assert.equal(readInvitation(data).valid, true);
});
test('only Google Maps links survive', () => {
  assert.equal(safeMap('https://maps.app.goo.gl/abc'), 'https://maps.app.goo.gl/abc');
  assert.ok(safeMap('https://www.google.com/maps/place/x'));
  for (const bad of ['javascript:alert(1)', 'http://maps.google.com/x', 'https://www.google.com/url?q=x', 'https://maps.google.com.jahat.id/', 'https://maps.jahat.id/maps']) assert.equal(safeMap(bad), null, bad);
  assert.match(mapLink(sample().events[0]!), /query=Masjid%20Contoh/);
});
test('hidden characters are dropped and long text is cut', () => {
  const data = sample(); data.nick1 = ' Ayu\u202E \u200B'; data.opening = 'a'.repeat(900);
  const read = readInvitation(data);
  assert.ok(read.valid && read.value.nick1 === 'Ayu' && read.value.opening.length === 400);
});
test('slug, guest link, hours and the first event', () => {
  assert.equal(invitationSlug({ nick1: 'Né', nick2: 'M. Yusuf ' }), 'ne-m-yusuf');
  assert.equal(invitationSlug({ nick1: '???', nick2: '' }), 'undangan');
  assert.equal(guestFrom(new URL(guestLink('https://x.id/undangan/a-b', 'Bapak  Ali & Ibu #1')).hash), 'Bapak Ali & Ibu #1');
  assert.equal(guestFrom('#%E0%A4%A'), '');
  assert.equal(hours({ start: '11:00', end: '' }, 'WITA'), '11.00 WITA sampai selesai');
  const data = sample(); data.events.reverse();
  assert.equal(firstEvent(data)!.name, 'Akad nikah');
  assert.equal(new Date(startsAt(firstEvent(data)!, 'WIB')).toISOString(), '2027-06-12T01:00:00.000Z');
});
test('a design that is not paid for falls back to the free one', () => {
  assert.equal(shownModel('kawung', 'FREE'), 'benang');
  assert.equal(shownModel('joglo', 'FREE'), 'payung');
  assert.equal(shownModel('mawar', 'FREE'), 'jendela');
  assert.equal(shownModel('kawung', 'BASIC'), 'kawung');
  assert.equal(shownModel('tidak-ada', 'BASIC'), 'jendela');
  assert.equal(shownModel('taman', 'FREE'), 'payung');
  assert.equal(shownModel('aksara', 'BASIC'), 'benang');
});
test('every level has a photo, a cartoon and a plain design', () => {
  for (const free of [true, false]) assert.deepEqual([...new Set(INVITATION_MODELS.filter((model) => model.free === free).map((model) => model.style))].sort(), ['foto', 'kartun', 'polos']);
});
test('the WhatsApp number is cleaned or refused', () => {
  for (const good of ['0812 3456 7890', '+62 812-3456-7890', '6281234567890', '81234567890']) assert.equal(rsvpNumber(good), '6281234567890', good);
  assert.equal(rsvpNumber(' '), '');
  for (const bad of ['12345', '021 555 1234', '0812', 'abc']) assert.equal(rsvpNumber(bad), null, bad);
});
test('the calendar gets the right hours, also past midnight', () => {
  const event = sample().events[0]!;
  assert.match(calendarLink(event, 'WITA', 'A & B'), /dates=20270612T000000Z%2F20270612T020000Z/);
  assert.match(calendarLink({ ...event, start: '20:00', end: '01:00' }, 'WIB', 'A & B'), /dates=20270612T130000Z%2F20270612T150000Z/);
});
test('older invitations without the new parts are still read', () => {
  const { look: _a, quote: _b, quoteBy: _c, note: _d, also: _e, rsvp: _f, ...old } = sample();
  const read = readInvitation(old);
  assert.ok(read.valid && read.value.look === 'hijab' && read.value.rsvp === '');
});
test('a higher level never loses what a lower one has', () => {
  for (const { name, values } of PLAN_FEATURES) { assert.equal(values.length, INVITATION_PLANS.length); values.forEach((value, index) => assert.ok(!values[index - 1] || value, name)); }
});
test('a birthday needs one name and an age, and keeps nothing of a couple', () => {
  for (const model of modelsOf('ulang-tahun')) { const read = readInvitation(sampleOf(model.id), 'ulang-tahun'); assert.ok(read.valid && read.value.age && honored(read.value) === read.value.nick1); }
  const read = (change: object) => { const result = readInvitation({ ...sampleOf('lilin'), ...change }, 'ulang-tahun'); return result.valid ? result.value : result.field; };
  for (const age of ['', '0', '07', '120', 'enam', '-3']) assert.equal(read({ age }), 'age', age);
  assert.equal(read({ nick1: '' }), 'nick1');
  const value = read({ nick2: 'Bima', full2: 'Bima', parents2: 'x' });
  assert.ok(typeof value === 'object' && !value.nick2 && !value.full2 && !value.parents2);
  assert.equal(freeModel('mawar'), 'jendela');
  assert.equal(freeModel('karcis'), 'karcis');
  assert.ok(decodeURIComponent(rsvpLink({ rsvp: '62812', nick1: 'Dara', nick2: '' }, true, 'Sari', 'ulang-tahun')).endsWith('di ulang tahun Dara.'));
});
test('aqiqah and khitanan need a name only, and keep a day of birth where it belongs', () => {
  for (const kind of ['aqiqah', 'khitanan'] as const) {
    assert.equal(modelsOf(kind).length, 3);
    for (const model of modelsOf(kind)) { const read = readInvitation({ ...sampleOf(model.id), age: '7', born: '2027-05-29', nick2: 'x' }, kind); assert.ok(read.valid && !read.value.age && !read.value.nick2 && read.value.born === (kind === 'aqiqah' ? '2027-05-29' : '')); }
    const nameless = readInvitation({ ...sampleOf(modelsOf(kind)[0]!.id), nick1: '' }, kind); assert.ok(!nameless.valid && nameless.field === 'nick1');
  }
  const wrong = readInvitation({ ...sampleOf('bulan'), born: '2027-02-30' }, 'aqiqah'); assert.ok(!wrong.valid && wrong.field === 'born');
});

test('graduations, thanksgivings and gatherings: three free and three paid designs each, with samples that pass the form', () => {
  for (const kind of ['wisuda', 'syukuran', 'pengajian'] as const) {
    const models = modelsOf(kind);
    for (const free of [true, false]) assert.deepEqual(models.filter((model) => model.free === free).map((model) => model.style).sort(), ['foto', 'kartun', 'polos']);
    for (const model of models) assert.equal(readInvitation(sampleOf(model.id), kind).valid, true, model.id);
  }
  assert.equal(occasionOf({ nick1: 'Kajian Subuh', nick2: '' }, 'pengajian'), 'Kajian Subuh');
  assert.equal(occasionOf({ nick1: 'Remaja Masjid', nick2: '' }, 'pengajian'), 'pengajian Remaja Masjid');
});
