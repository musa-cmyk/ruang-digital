import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { claudeText, clientMessage, draftOutline, openQuestions, questionsFor, withoutContacts } from '../questions.ts';

const brief = { number: 1, title: 'Katalog kue', service: 'website', outline: null, answers: { story: 'Hubungi saya di 0812-3456-7890 atau rina@contoh.id', goal: 'Pesan tanpa menunggu', must: '- daftar barang\n2. tombol pesan', doubts: 'Perlu login?' } };

test('only what is unknown is asked', () => {
  const open = openQuestions('website', brief.answers).map((question) => question.key);
  assert.ok(open.includes('pages') && !open.includes('goal') && !open.includes('doubts'));
  assert.ok(!clientMessage('Rina', 'website', brief.answers).includes('paling ingin dicapai'));
  assert.ok(questionsFor('kasir').some((question) => question.key === 'devices') && !questionsFor('website').some((question) => question.key === 'devices'));
  for (const service of ['website', 'kasir', 'sekolah', 'template', 'lainnya']) for (const { key } of questionsFor(service)) assert.match(key, /^[a-z]{2,20}$/);
});

test('the outline names what is known and what is not', () => {
  const text = draftOutline(brief);
  assert.ok(text.includes('Fitur wajib\n- daftar barang\n- tombol pesan'));
  assert.ok(text.includes('Belum jelas\n') && text.includes('- Kapan dibutuhkan') && text.includes('- Perlu login?'));
});

test('nothing private goes along to Claude', () => {
  const text = claudeText(brief);
  assert.ok(text.includes('[nomor]') && text.includes('[email]') && !text.includes('3456') && !text.includes('rina@'));
  assert.equal(withoutContacts('+62 812 3456 7890, 62812345678 dan Rp3.000.000 untuk 60 barang'), '[nomor], [nomor] dan Rp3.000.000 untuk 60 barang');
});
