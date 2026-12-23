'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@ruang-digital/ui/components/logo';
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
        className="flex h-16 shrink-0 items-center border-b border-border px-4"
        data-shell-brand="true"
      >
        <Link
          href="/dashboard"
          onClick={onNavigate}
          aria-label="Ruang Digital, ke Dashboard"
          className="rounded focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
        >
          <Logo className="h-10 w-auto" />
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
            <h3 className="px-3 pb-1 text-xs font-semibold text-muted-foreground">
              {group.groupTitle}
            </h3>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isRouteActive(pathname, item.href);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      prefetch={item.upcoming ? false : undefined}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={`flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        active
                          ? 'bg-accent font-semibold text-accent-foreground'
                          : 'font-medium text-foreground/80 hover:bg-surface-elevated hover:text-foreground'
                      }`}
                    >
                      <item.icon className="size-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.title}</span>
                      {item.upcoming && !active && <span className="ml-auto text-xs font-normal text-muted-foreground">Segera</span>}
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

