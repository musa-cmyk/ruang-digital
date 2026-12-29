'use client';

import { useState, type ReactNode } from 'react';

/** A long grid starts with its first dozen. The rest is already on the page, only folded away. */
export function Few({ className, count, children }: { className: string; count: number; children: ReactNode }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className={all || count <= 12 ? className : `${className} is-few`}>{children}</ul>
      {!all && count > 12 && <p className="wrap few-more"><button type="button" className="button water button-line" onClick={() => setAll(true)}>{`Tampilkan semua ${count}`}</button></p>}
    </>
  );
}
