'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAVIGATION_DOMAINS } from './navigation';
import { Badge } from '@ruang-digital/ui/components/badge';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

function getRouteTitle(pathname: string): string {
  const match = NAVIGATION_DOMAINS.flatMap((g) => g.items).find(
    (item) => item.href === pathname
  );
  if (match) return match.title;

  const prefixMatch = NAVIGATION_DOMAINS.flatMap((g) => g.items)
    .filter((item) => item.href !== '/')
    .find((item) => pathname.startsWith(item.href + '/'));
  if (prefixMatch) return prefixMatch.title;

  return 'Owner Control';
}

export function TopBar() {
  const pathname = usePathname();
  const pageTitle = getRouteTitle(pathname);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      if (isSupabaseConfigured()) {
        const supabase = createClient();
        await supabase.auth.signOut();
      }
    } catch {
      // Ignore errors on sign out
    } finally {
      setIsSigningOut(false);
      window.location.href = '/login';
    }
  };

  return (
    <div
      data-shell-nav="topbar"
      className="flex w-full min-w-0 items-center justify-between gap-2 sm:gap-4"
    >
      {/* Left Context / Breadcrumb Area */}
      <div
        data-shell-slot="breadcrumb"
        className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2 text-xs"
      >
        <span className="hidden sm:inline shrink-0 text-muted-foreground">
          Ruang Digital
        </span>
        <span
          className="hidden sm:inline shrink-0 text-muted-foreground/40"
          aria-hidden="true"
        >
          /
        </span>
        <span className="truncate font-medium text-foreground">
          {pageTitle}
        </span>
      </div>

      {/* Right Action / Control Area */}
      <div
        data-shell-slot="actions"
        className="flex shrink-0 items-center gap-2 sm:gap-2.5"
      >
        {/* Search Placeholder (restored at md+) */}
        <div data-shell-slot="search" className="hidden md:block">
          <input
            type="search"
            placeholder="Cari entitas..."
            disabled
            aria-label="Cari entitas"
            className="h-8 w-44 rounded-md border border-border bg-background px-2.5 text-xs text-muted-foreground placeholder:text-muted-foreground/50 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        {/* Quick Create Placeholder (restored at md+) */}
        <div data-shell-slot="quick-create" className="hidden md:block">
          <button
            type="button"
            disabled
            aria-label="Quick create action placeholder"
            className="inline-flex h-8 items-center justify-center rounded-md border border-border bg-surface-elevated px-2.5 text-xs font-medium text-muted-foreground opacity-60 disabled:cursor-not-allowed"
          >
            + Buat
          </button>
        </div>

        {/* Notifications Link */}
        <div data-shell-slot="notifications">
          <Link
            href="/notifications"
            className="inline-flex h-8 items-center rounded-md px-2 sm:px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-fast hover:bg-surface-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
          >
            Notifikasi
          </Link>
        </div>

        {/* Profile / Role Badge & Sign Out */}
        <div data-shell-slot="profile" className="flex items-center gap-1.5 sm:gap-2">
          <Badge
            variant="outline"
            className="h-7 rounded border-border bg-surface-elevated/50 px-2 text-xs font-semibold tracking-wider text-muted-foreground"
          >
            OWNER
          </Badge>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            aria-label="Keluar dari sesi Owner"
            className="inline-flex h-7 items-center justify-center rounded border border-border bg-surface-elevated/40 px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:opacity-50"
          >
            {isSigningOut ? 'Keluar...' : 'Keluar'}
          </button>
        </div>
      </div>
    </div>
  );
}

