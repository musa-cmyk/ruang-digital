import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyInvitation, firstEvent, guestFrom, guestLink, hours, invitationSlug, mapLink, readInvitation, safeMap, SAMPLE_INVITATION, shownModel, startsAt } from '../src/invitation.ts';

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
  assert.equal(shownModel('kawung', 'FREE'), 'lengkung');
  assert.equal(shownModel('kawung', 'BASIC'), 'kawung');
  assert.equal(shownModel('tidak-ada', 'BASIC'), 'lengkung');
});
