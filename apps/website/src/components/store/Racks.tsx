'use client';

import { useEffect, useState, type ReactNode } from 'react';

export interface Rack { id: string; name: string; picture: ReactNode; soon?: boolean; content: ReactNode }

/** One group at a time. The address keeps the group, so a link can open it directly. */
export function Racks({ racks }: { racks: Rack[] }) {
  const [open, setOpen] = useState(racks[0]!.id);
  useEffect(() => {
    const read = () => { const id = window.location.hash.slice(1).split('-')[0]!; if (racks.some((rack) => rack.id === id)) setOpen(id); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [racks]);
  const choose = (id: string) => { setOpen(id); window.history.replaceState(window.history.state, '', `#${id}`); };
  return (
    <>
      <div className="wrap racks" role="group" aria-label="Kelompok etalase">
        {racks.map((rack) => <button key={rack.id} type="button" aria-pressed={open === rack.id} onClick={() => choose(rack.id)}>{rack.picture}<strong>{rack.name}</strong>{rack.soon && <em>Segera</em>}</button>)}
      </div>
      {racks.map((rack) => <div key={rack.id} hidden={open !== rack.id}>{rack.content}</div>)}
    </>
  );
}
