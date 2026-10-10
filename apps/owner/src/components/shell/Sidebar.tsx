'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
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

export interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps = {}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main Navigation"
      data-shell-nav="sidebar"
      className="flex min-h-full flex-col bg-surface text-foreground"
    >
      {/* Brand Identity Area */}
      <div
        className="flex h-14 shrink-0 items-center border-b border-border px-4"
        data-shell-brand="true"
      >
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex flex-col rounded focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
        >
          <span className="text-sm font-semibold tracking-tight text-foreground">
            Ruang Digital
          </span>
          <span className="text-xs font-medium text-muted-foreground">
            Owner Control
          </span>
        </Link>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 space-y-5 px-3 py-4">
        {NAVIGATION_DOMAINS.map((group) => (
          <div
            key={group.groupTitle}
            className="space-y-1"
            data-shell-nav-group="true"
          >
            <h3 className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">
              {group.groupTitle}
            </h3>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isRouteActive(pathname, item.href);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={`flex h-8 items-center rounded-md text-xs transition-colors duration-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary ${
                        active
                          ? 'bg-surface-elevated text-foreground font-semibold border-l-2 border-primary pl-2 pr-2.5'
                          : 'text-muted-foreground hover:bg-surface-elevated/60 hover:text-foreground px-2.5'
                      }`}
                    >
                      {item.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}

