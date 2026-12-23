'use client';

import { useState } from 'react';
import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import { useMenuPreferences } from './MenuPreferences';
import { DEFAULT_ARCHIVED, FIXED_MENUS, NAVIGATION_DOMAINS } from './navigation';
import type { NavItem } from './types';

export function MenuManager() {
  const { archived, setArchived } = useMenuPreferences();
  const [notice, setNotice] = useState<{ text: string; warning: boolean; href?: string } | null>(null);

  function toggle(item: NavItem) {
    const show = archived.includes(item.href);
    setArchived(show ? archived.filter((href) => href !== item.href) : [...archived, item.href]);
    setNotice(!show ? { text: `${item.title} diarsipkan.`, warning: false }
      : item.upcoming ? { text: `${item.title} dimunculkan, tapi belum berfungsi. Isinya masih contoh tampilan.`, warning: true, href: item.href }
      : { text: `${item.title} dimunculkan.`, warning: false, href: item.href });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={archived.length === 0} onClick={() => { setArchived([]); setNotice({ text: 'Semua menu dimunculkan. Yang bertanda Belum aktif masih contoh tampilan.', warning: true }); }}>Tampilkan semua</Button>
        <Button variant="outline" onClick={() => { setArchived(DEFAULT_ARCHIVED); setNotice({ text: 'Hanya menu yang sudah berfungsi yang ditampilkan.', warning: false }); }}>Hanya yang berfungsi</Button>
      </div>
      <div aria-live="polite" className="sticky top-0 z-10">
        {notice && <p className={`flex flex-wrap items-center gap-2 rounded-md border bg-surface p-3 text-sm shadow-md ${notice.warning ? 'border-warning/60 text-warning' : 'border-success/40 text-success'}`}>
          {notice.warning && <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />}{notice.text}{notice.href && <Link href={notice.href} className="font-semibold underline">Buka</Link>}</p>}
      </div>
      <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
        {NAVIGATION_DOMAINS.map((group) => (
          <section key={group.groupTitle}>
            <h2 className="mb-2 font-semibold text-foreground">{group.groupTitle}</h2>
            <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
              {group.items.map((item) => {
                const shown = !archived.includes(item.href);
                const fixed = FIXED_MENUS.includes(item.href);
                return (
                  <li key={item.href} className="flex min-h-12 items-center gap-3 px-4 py-2 text-sm">
                    <item.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="text-foreground">{item.title}</span>
                    {item.upcoming && <span className="text-xs font-medium text-warning">Belum aktif</span>}
                    {fixed ? <span className="ml-auto text-xs text-muted-foreground">Selalu tampil</span> : (
                      <button type="button" role="switch" aria-checked={shown} aria-label={`Tampilkan ${item.title}`} onClick={() => toggle(item)}
                        className={`ml-auto inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${shown ? 'justify-end border-primary bg-primary' : 'justify-start border-muted-foreground bg-muted'}`}>
                        <span className={`size-4 rounded-full ${shown ? 'bg-primary-foreground' : 'bg-muted-foreground'}`} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
