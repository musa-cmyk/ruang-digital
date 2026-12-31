import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { DEMO_MODELS, demoTitle, dressPage, fillPage, shortName, tidyName } from '../src/demo-models';
import { MODELS } from '../src/models';

const page = (name: string) => readFileSync(new URL(`../../../apps/website/public/contoh/template/${name}.html`, import.meta.url), 'utf8');
/** What the page itself calls the business. None of it may stay in the visitor's demo. */
const OLD = /Sekar Embun|Munthu|MUNTHU|Semola|Sisiran|Kencana|Kos Kenari|Arena Tujuh|Pendopo|Tamasya|Pearlmint|Binar Pagi|Rawit(?! Satu berbaris)|Bagas|Drillia|Lereng Fajar|Hantara|Striders|Selaras|kirana<|sketsa<|lawang<|Retroka|Gridia|Lumora|Brightloom|Mpuskita|Lumenbay|Pasar Malam|Kotabit|KOTABIT|PUTAR\b|Kilau|KILAU|Pasira|PASIRA|'Mira'|Gerakin|Gagasan|Raka\b|Lintang|Nyala|5R XR/;

test('every complete website model can become a demo; apps and the effects collection cannot', () => {
  const left = MODELS.filter((model) => !DEMO_MODELS.includes(model)).map((model) => model.code);
  assert.ok(left.every((code) => /^(E|S|K)-/.test(code)), left.join(' '));
  assert.ok(DEMO_MODELS.length >= 45);
});

test('the name of the example is gone everywhere, and the visitor\'s name is there', () => {
  for (const model of DEMO_MODELS) {
    if (!model.page) continue;
    const out = fillPage(page(model.page), model.page, { name: 'Zaitun Makmur', town: 'Klaten', phone: '6281200000001', title: demoTitle(model) ? 'Datang saja dulu' : null }, 'https://contoh.test');
    // The list of old and new names that repairs WhatsApp messages, and notes in the code, may still name it.
    const seen = out.replace(/"pairs":\[[\s\S]*?\]\]\}/, '').replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '').replace(/\/\/ [^\n]*/g, '');
    const found = OLD.exec(seen);
    assert.equal(found && seen.slice(Math.max(0, found.index - 60), found.index + 40), null, model.code);
    assert.match(seen, /zaitun/i, model.code);
    assert.equal(seen.split('window.rdOpen=').length, 2, `${model.code} helper`);
    if (demoTitle(model)) assert.match(out, /Datang saja dulu/, model.code);
  }
});

test('nothing typed can become code', () => {
  assert.equal(tidyName('<script>alert(1)</script>'), null);
  assert.equal(tidyName('Beli di www.jahat.com'), null);
  assert.equal(tidyName('jahat.site'), null);
  assert.equal(tidyName('a'), null);
  assert.equal(tidyName('  Dapur   Bu Sari '), 'Dapur Bu Sari');
  assert.equal(tidyName("Kopi O'neng & Co."), 'Kopi O’neng & Co.');
  assert.equal(tidyName('Nama usaha yang panjangnya lebih dari batas'), null);
  const out = fillPage(page('rumah-makan'), 'rumah-makan', { name: '"><img src=x>`${1}`', town: "'</script>", phone: null, title: '</h1><script>x()</script>' }, 'https://contoh.test');
  assert.ok(!out.includes('<img src=x') && !out.includes('<script>x()'));
});

test('a long name is shortened for giant letters, and a page made by hand gets the same help', () => {
  assert.equal(shortName('Kedai Kopi Bu Sulistyowati'), 'Kedai Kopi');
  assert.equal(shortName('Sulistyowatiningsih'), 'Sulistyowatiningsih');
  const out = dressPage('<!doctype html><html><head><title>x</title></head><body></body></html>', { name: 'Kopi & Teh', phone: '+62 812' }, 'https://contoh.test');
  assert.match(out, /<title>Kopi &amp; Teh<\/title>/);
  assert.match(out, /"wa":"62812"/);
});

test('every outside photo of the models is on the list of copies', () => {
  const list = new Set(JSON.parse(readFileSync(new URL('../../../apps/website/src/lib/photo-list.json', import.meta.url), 'utf8')) as string[]);
  const dir = new URL('../../../apps/website/public/contoh/template/', import.meta.url);
  for (const file of readdirSync(dir)) for (const [, id] of readFileSync(new URL(file, dir), 'utf8').matchAll(/images\.unsplash\.com\/(photo-[\w-]+)/g)) assert.ok(list.has(id!), `${file}: ${id}. Jalankan daftar fotonya lagi.`);
});
