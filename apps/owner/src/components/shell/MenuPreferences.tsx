'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { COMPACT_COOKIE, MENU_COOKIE } from './navigation';

interface Preferences { archived: string[]; setArchived: (hrefs: string[]) => void; compact: boolean; setCompact: (compact: boolean) => void }
const Context = createContext<Preferences | null>(null);
/** 400 days is the longest a browser keeps a cookie. The server reads it, so the menu never flickers. */
const save = (name: string, value: string) => { document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=34560000; samesite=lax`; };

export function MenuPreferencesProvider({ archived: initialArchived, compact: initialCompact, children }: { archived: string[]; compact: boolean; children: ReactNode }) {
  const [archived, updateArchived] = useState(initialArchived);
  const [compact, updateCompact] = useState(initialCompact);
  return (
    <Context.Provider value={{
      archived, setArchived: (hrefs) => { updateArchived(hrefs); save(MENU_COOKIE, hrefs.join(',')); },
      compact, setCompact: (value) => { updateCompact(value); save(COMPACT_COOKIE, value ? '1' : '0'); },
    }}>{children}</Context.Provider>
  );
}

export function useMenuPreferences(): Preferences {
  const value = useContext(Context);
  if (!value) throw new Error('useMenuPreferences needs MenuPreferencesProvider');
  return value;
}
