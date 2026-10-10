import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire, Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

// Render the real TSX component with inert navigation/action boundaries.
// This catches controls hidden by JSX conditions, unlike source-text contracts.
const filename = fileURLToPath(new URL('../../../apps/owner/src/components/sales/QuotationListClient.tsx', import.meta.url));
const source = readFileSync(filename, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
}).outputText;
const componentModule = new Module(filename);
const localRequire = createRequire(filename);
componentModule.require = (specifier) => {
  if (specifier === 'next/navigation') return { useRouter: () => ({ push() {}, refresh() {} }) };
  if (specifier === 'next/link') return { __esModule: true, default: ({ children, ...props }) => React.createElement('a', props, children) };
  if (specifier === '@ruang-digital/ui/components/button') return { Button: ({ children, ...props }) => React.createElement('button', props, children) };
  if (specifier === '@/lib/sales/actions') return { createQuotationAction: () => { throw new Error('No database calls permitted in this render test'); } };
  return localRequire(specifier);
};
componentModule._compile(compiled, filename);
const { QuotationListClient } = componentModule.exports;

function render(props) {
  return renderToStaticMarkup(React.createElement(QuotationListClient, { rows: [], clients: [], leads: [], ...props }));
}

test('client-list failure still exposes an enabled source selector with the available lead source', () => {
  const html = render({ clientsLoaded: false, leadsLoaded: true });
  const selector = html.match(/<select\b[^>]*>[\s\S]*?<\/select>/)?.[0];
  assert.ok(selector, 'User must be able to switch away from unavailable client data');
  assert.doesNotMatch(selector, /\bdisabled\b/);
  assert.match(selector, /value="CLIENT"/);
  assert.match(selector, /value="LEAD"/);
  assert.match(html, /role="alert"/);
});

test('lead-list failure still allows draft creation from a loaded client', () => {
  const html = render({ clientsLoaded: true, leadsLoaded: false, clients: [{ id: 'client-1', name: 'Client fixture', status: 'ACTIVE' }] });
  assert.match(html, /value="client-1"/);
  const createButton = html.match(/<button\b[^>]*>Buat draft<\/button>/)?.[0];
  assert.ok(createButton);
  assert.doesNotMatch(createButton, /\bdisabled\b/);
});

test('archived client retains its historical quotation name without appearing as a new draft source', () => {
  const html = render({ clientsLoaded: true, leadsLoaded: true,
    clients: [{ id: 'archived-client', name: 'Archived client fixture', status: 'ARCHIVED' }],
    rows: [{ quotation: { id: 'quotation-fixture', client_id: 'archived-client', quotation_number: 'QT-TEST', created_at: '2026-10-10' }, latestVersion: null }],
  });
  assert.match(html, /Archived client fixture/);
  assert.doesNotMatch(html, /<option[^>]*value="archived-client"/);
  assert.match(html, /href="\/sales\/quotations\/quotation-fixture"/);
});
