import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { INVITATION_KINDS, INVITATION_MODELS, kindOfModel } from '../src/invitation';
import { MODELS } from '../src/models';
import { mistakes, searchIndex } from '../src/search';
import { isTag, kindTags, modelTags, POPULAR, similarModels, tagsFromText } from '../src/tags';

const all = [...MODELS.map((model) => ({ id: model.code, title: model.name, note: model.for, ...modelTags(model.code) })), ...INVITATION_MODELS.map((model) => ({ id: `undangan-${model.id}`, title: model.name, note: INVITATION_KINDS.find((kind) => kind.id === kindOfModel(model.id))!.title, ...kindTags(kindOfModel(model.id)) }))];
const find = searchIndex(all);
const top = (query: string) => find(query)?.items[0]?.id;

test('every model says what it is good for and what people search it with', () => {
  for (const model of MODELS) { const { tags, words } = modelTags(model.code); assert.ok(tags.length >= 2 && words.length >= 4, model.code); assert.ok(tags.every(isTag), model.code); assert.equal(new Set(tags).size, tags.length); }
  assert.ok(POPULAR.every(isTag));
});
test('a typing mistake is understood and said', () => {
  for (const [typed, meant, first] of [['pasar malm', 'pasar malam', 'W-33'], ['restorn', 'restoran', 'W-5'], ['barbersop', 'barbershop', 'W-7'], ['sewa mobl', 'sewa mobil', 'W-8'], ['kpoi', 'kopi', 'W-23'], ['Lapangan Futsl', 'lapangan futsal', 'W-10'], ['arsitk', 'arsitek', 'W-42']] as const) { assert.equal(find(typed)?.meant, meant, typed); assert.equal(top(typed), first, typed); }
});
test('other words for the same thing are found without a correction', () => {
  for (const [typed, first] of [['bengkel', 'W-68'], ['compro', 'W-25'], ['cv', 'W-18'], ['petshop', 'W-31'], ['kost', 'W-9'], ['cafe', 'W-23'], ['jual rumah', 'W-11'], ['PPDB', 'W-14'], ['bajunya', 'W-30'], ['w-5', 'W-5']] as const) { assert.equal(top(typed), first, typed); assert.equal(find(typed)?.meant, null, typed); }
  assert.match(top('sunatan')!, /^undangan-/);
});
test('a guess that does not fit the other words is not made, and nonsense stays empty', () => {
  assert.equal(find('roti bakar')?.meant, null); assert.deepEqual(find('xyzqwk'), { items: [], meant: null, tags: [] }); assert.equal(find('website'), null); assert.equal(find('  '), null);
  assert.ok(!find('guru')!.items.some((item) => item.id === 'W-37'));
});
test('the subjects lead further', () => {
  assert.deepEqual(find('pasar malam')!.tags.slice(0, 2), ['bazar', 'jajanan']);
  assert.ok(find('wisuda')!.tags.includes('syukuran') && !find('wisuda')!.tags.includes('wisuda'));
  assert.equal(similarModels('W-23', 3).length, 3); assert.ok(similarModels('W-23', 4).includes('W-5')); assert.ok(!similarModels('W-23', 6).includes('W-23'));
  assert.ok(tagsFromText('Template kafe dan roastery').includes('kopi'));
});
test('counting mistakes', () => { assert.equal(mistakes('malm', 'malam', 2), 1); assert.equal(mistakes('kpoi', 'kopi', 1), 1); assert.equal(mistakes('abc', 'xyzabc', 2), 3); });
