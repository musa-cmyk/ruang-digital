'use client';

import { useLanguage } from '@ruang-digital/ui/components/language';

export function Headline({ id, en }: { id: string; en: string }) {
  return <h1 translate="no">{useLanguage() === 'en' ? en : id}</h1>;
}
