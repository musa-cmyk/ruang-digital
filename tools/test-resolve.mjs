// Lets `node --test` read the TypeScript sources the way the apps do: imports without an ending, and the shared package by name.
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';

registerHooks({ resolve(name, context, next) {
  if (name === '@ruang-digital/business') return next(new URL('../packages/business/src/index.ts', import.meta.url).href, context);
  if (name.startsWith('.') && !/\.\w+$/.test(name) && context.parentURL) { const file = new URL(`${name}.ts`, context.parentURL); if (existsSync(file)) return next(file.href, context); }
  if (name === 'next/server') return next('next/server.js', context);
  return next(name, context);
} });
