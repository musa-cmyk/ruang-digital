import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { menuCounts, menuGaps } from '../menu-status.ts';

const menus = ['/projects', '/projects/tasks', '/projects/portfolio', '/crm/leads', '/sales/orders'];
const full = { services: 2, missingFiles: [], productsWithoutLink: 0, payable: true, devices: 1 };

test('each waiting thing counts once, at its own menu', () => {
  const items = [{ kind: 'project', href: '/projects/1' }, { kind: 'task', href: '/projects/1' }, { kind: 'feedback', href: '/projects/portfolio#masukan' }, { kind: 'lead', href: '/crm/leads/2' }, { kind: 'purchase', href: '/sales/orders' }, { kind: 'purchase', href: '/sales/orders' }, { kind: 'x', href: '/lain' }];
  assert.deepEqual(menuCounts(items, menus), { '/projects': 1, '/projects/tasks': 1, '/projects/portfolio': 1, '/crm/leads': 1, '/sales/orders': 2 });
});

test('a mark only when something is really missing', () => {
  assert.deepEqual(menuGaps(full), {});
  assert.deepEqual(menuGaps({ services: null, missingFiles: null, productsWithoutLink: null, payable: null, devices: null }), {}, 'unknown is not missing');
  assert.deepEqual(Object.keys(menuGaps({ services: 0, missingFiles: ['X-1'], productsWithoutLink: 2, payable: true, devices: 0 })).sort(), ['/sales/boxqu', '/sales/services', '/sales/store', '/settings']);
  assert.match(menuGaps({ ...full, payable: false, devices: 0 })['/settings'], /pembayaran/, 'money before notifications');
});
