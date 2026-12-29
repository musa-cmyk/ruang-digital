'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bell, LogOut } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { CountMark, useMenuStatus } from './MenuStatus';
import { NAVIGATION_DOMAINS } from './navigation';
import { LanguageButton } from '@ruang-digital/ui/components/language';
import { Badge } from '@ruang-digital/ui/components/badge';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

function getRouteTitle(pathname: string): string {
  if (pathname === '/menu') return 'Atur menu';
  const match = NAVIGATION_DOMAINS.flatMap((g) => g.items).find(
    (item) => item.href === pathname
  );
  if (match) return match.title;

  const prefixMatch = NAVIGATION_DOMAINS.flatMap((g) => g.items)
    .filter((item) => item.href !== '/')
    .filter((item) => pathname.startsWith(item.href + '/'))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (prefixMatch) return prefixMatch.title;

  return 'Owner Control';
}

export function TopBar() {
  const pathname = usePathname();
  const pageTitle = getRouteTitle(pathname);
  const { total } = useMenuStatus();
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
        className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2 text-sm"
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
        <LanguageButton className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors duration-fast hover:bg-surface-elevated hover:text-foreground aria-pressed:bg-accent aria-pressed:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary" />
        {/* Notifications Link */}
        <div data-shell-slot="notifications">
          <Link
            href="/notifications"
            aria-label="Notifikasi"
            className="inline-flex h-9 items-center gap-2 rounded-md px-2.5 text-sm font-medium text-muted-foreground transition-colors duration-fast hover:bg-surface-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
          >
            <Bell className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Notifikasi</span>
            {total > 0 && <CountMark count={total} />}
          </Link>
        </div>

        {/* Profile / Role Badge & Sign Out */}
        <div data-shell-slot="profile" className="flex items-center gap-1.5 sm:gap-2">
          <Badge
            variant="outline"
            className="hidden h-7 rounded sm:inline-flex border-border bg-surface-elevated/50 px-2 text-xs font-semibold tracking-wider text-muted-foreground"
          >
            OWNER
          </Badge>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            aria-label="Keluar dari sesi Owner"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:opacity-50"
          >
            <LogOut className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">{isSigningOut ? 'Keluar...' : 'Keluar'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

