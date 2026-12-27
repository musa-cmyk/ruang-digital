'use client';

import { Fragment, type CSSProperties } from 'react';
import { useLanguage } from '@ruang-digital/ui/components/language';

/** The words rise one by one, so each language needs its own list of words. */
export function Headline({ id, en }: { id: string; en: string }) {
  const text = useLanguage() === 'en' ? en : id;
  return <h1 translate="no">{text.split(' ').map((word, index) => <Fragment key={`${word}${index}`}><span className="rise"><span style={{ '--n': index } as CSSProperties}>{word}</span></span>{' '}</Fragment>)}</h1>;
}
