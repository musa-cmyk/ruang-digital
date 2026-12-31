import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('every tag has its icon', () => {
  const icons = JSON.parse(readFileSync(new URL('../src/components/layout/tag-icons.json', import.meta.url), 'utf8'));
  const names = [...readFileSync(new URL('../../../packages/business/src/tags.ts', import.meta.url), 'utf8').matchAll(/icon: '([a-z0-9-]+)'/g)].map((found) => found[1]);
  assert.ok(names.length > 40);
  for (const name of names) assert.ok(icons[name]?.length > 0, name);
});
