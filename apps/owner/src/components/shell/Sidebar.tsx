'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PanelLeftClose, PanelLeftOpen, SlidersHorizontal } from 'lucide-react';
import { Logo, LogoMark } from '@ruang-digital/ui/components/logo';
import { CountMark, GapMark, useMenuStatus } from './MenuStatus';
import { useMenuPreferences } from './MenuPreferences';
import { NAVIGATION_DOMAINS } from './navigation';

const ALL_NAV_HREFS = NAVIGATION_DOMAINS.flatMap((group) =>
  group.items.map((item) => item.href)
);

function isRouteActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href !== '/' && pathname.startsWith(href + '/')) {
    const hasMoreSpecific = ALL_NAV_HREFS.some(
      (other) =>
        other !== href &&
        other.startsWith(href) &&
        (pathname === other || pathname.startsWith(other + '/'))
    );
    return !hasMoreSpecific;
  }
  return false;
}

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export interface SidebarProps {
  onNavigate?: () => void;
  /** The phone drawer is always wide; only the desktop sidebar can shrink to icons. */
  drawer?: boolean;
}

export function Sidebar({ onNavigate, drawer = false }: SidebarProps = {}) {
  const pathname = usePathname();
  const { archived, compact: wantsCompact, setCompact } = useMenuPreferences();
  const { counts, gaps } = useMenuStatus();
  const compact = wantsCompact && !drawer;
  const current = useRef<HTMLAnchorElement>(null);
  // The menu is longer than most screens; the page you are on should be in sight.
  useEffect(() => { current.current?.scrollIntoView({ block: 'nearest' }); }, [pathname]);
  const row = (active: boolean) => `relative flex h-9 w-full items-center gap-3 rounded-md text-sm transition-colors duration-fast ${FOCUS} ${compact ? 'justify-center' : 'px-3'} ${active ? 'bg-accent font-semibold text-accent-foreground' : 'font-medium text-foreground/80 hover:bg-surface-elevated hover:text-foreground'}`;
  const label = compact ? 'sr-only' : 'truncate';
  const groups = NAVIGATION_DOMAINS.map((group) => ({ ...group, items: group.items.filter((item) => !archived.includes(item.href)) })).filter((group) => group.items.length > 0);

  return (
    <nav aria-label="Main Navigation" data-shell-nav="sidebar" className="flex h-full flex-col bg-surface text-foreground">
      <div className={`flex h-16 shrink-0 items-center border-b border-border ${compact ? 'justify-center' : 'px-4'}`} data-shell-brand="true">
        <Link href="/dashboard" onClick={onNavigate} aria-label="Ruang Digital, ke Dashboard" className={`rounded ${FOCUS}`}>
          {compact ? <LogoMark className="h-9 w-auto" /> : <Logo className="h-10 w-auto" />}
        </Link>
      </div>

      <div className={`min-h-0 flex-1 overflow-y-auto py-4 ${compact ? 'space-y-2 px-2' : 'space-y-5 px-3'}`}>
        {groups.map((group, index) => (
          <div key={group.groupTitle} className={`space-y-1 ${compact && index > 0 ? 'border-t border-border pt-2' : ''}`} data-shell-nav-group="true">
            <h3 className={compact ? 'sr-only' : 'px-3 pb-1 text-xs font-semibold text-muted-foreground'}>{group.groupTitle}</h3>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isRouteActive(pathname, item.href), count = counts[item.href] ?? 0, gap = gaps[item.href];
                return (
                  <li key={item.href}>
                    <Link ref={active ? current : undefined} href={item.href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
                      title={compact ? [item.title, gap].filter(Boolean).join('. ') : gap} className={row(active)}>
                      <item.icon className="size-4 shrink-0" aria-hidden="true" />
                      <span className={label}>{item.title}</span>
                      {(count > 0 || gap) && <span className={compact ? 'absolute -right-0.5 -top-0.5' : 'ml-auto flex items-center gap-1.5'}>{gap && !(compact && count > 0) && <GapMark reason={gap} small={compact} />}{count > 0 && <CountMark count={count} small={compact} />}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className={`shrink-0 space-y-0.5 border-t border-border py-3 ${compact ? 'px-2' : 'px-3'}`}>
        <Link href="/menu" onClick={onNavigate} aria-current={pathname === '/menu' ? 'page' : undefined} title={compact ? 'Atur menu' : undefined} className={row(pathname === '/menu')}>
          <SlidersHorizontal className="size-4 shrink-0" aria-hidden="true" /><span className={label}>Atur menu</span>
          {!compact && archived.length > 0 && <span className="ml-auto text-xs font-normal">{archived.length} diarsipkan</span>}
        </Link>
        {!drawer && (
          <button type="button" onClick={() => setCompact(!compact)} aria-expanded={!compact} title={compact ? 'Lebarkan menu' : undefined} className={row(false)}>
            {compact ? <PanelLeftOpen className="size-4 shrink-0" aria-hidden="true" /> : <PanelLeftClose className="size-4 shrink-0" aria-hidden="true" />}
            <span className={label}>{compact ? 'Lebarkan menu' : 'Kecilkan menu'}</span>
          </button>
        )}
      </div>
    </nav>
  );
}

/** Desktop column whose width follows the owner's choice. */
export function SidebarRegion() {
  const { compact } = useMenuPreferences();
  return <aside className={`hidden h-dvh shrink-0 border-r border-border bg-surface transition-[width] duration-fast lg:block print:hidden ${compact ? 'w-16' : 'w-64'}`} data-shell-sidebar="true" aria-label="Sidebar Navigation"><Sidebar /></aside>;
}
