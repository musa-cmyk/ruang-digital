'use client';

import { LanguageOverlay } from '@ruang-digital/ui/components/language';

const load = () => import('@/lib/en.json').then((file) => file.default as Record<string, string>);

export function Language() { return <LanguageOverlay load={load} />; }
