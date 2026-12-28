import * as React from 'react';
import type { ComponentType, ReactNode } from 'react';

type Motion = { default?: string; enter?: string; exit?: string; share?: string; name?: string; children: ReactNode };
/** The browser itself moves a picture of the old page and the new one, so this needs no animation library. Older React has no such component: the page then simply changes. */
const Boundary = (React as unknown as { ViewTransition?: ComponentType<Motion> }).ViewTransition;

/** Wraps a whole page. The way it moves (left or right) is decided in `Way`. */
export function Page({ name, children }: { name: string; children: ReactNode }) {
  const page = <div className="page">{children}</div>;
  return Boundary ? <Boundary key={name} default="none" enter="page" exit="page">{page}</Boundary> : page;
}

/** The same picture on two pages flies from its old place to the new one. */
export function SamePicture({ name, children }: { name: string; children: ReactNode }) {
  return Boundary ? <Boundary name={name} default="none" share="picture">{children}</Boundary> : <>{children}</>;
}
