import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { MenuPreferencesProvider } from './MenuPreferences';
import { MenuStatusProvider } from './MenuStatus';
import { SidebarRegion } from './Sidebar';
import { COMPACT_COOKIE, MENU_COOKIE, OLD_MENU_COOKIE, parseArchived } from './navigation';
import { TopBar } from './TopBar';
import { MobileNavigation } from './MobileNavigation';

export interface AppShellProps {
  children: ReactNode;
}

export async function AppShell({ children }: AppShellProps) {
  const saved = await cookies();
  return (
    <MenuPreferencesProvider archived={parseArchived(saved.get(MENU_COOKIE)?.value, saved.get(OLD_MENU_COOKIE)?.value)} compact={saved.get(COMPACT_COOKIE)?.value === '1'}>
    <MenuStatusProvider stamp={Date.now()}>
    <div
      className="flex h-dvh min-h-screen w-full overflow-hidden bg-background text-foreground"
      data-shell-root="true"
    >
      <SidebarRegion />

      {/* Main Region (TopBar + Main Content) */}
      <div
        className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden"
        data-shell-body="true"
      >
        {/* TopBar Region */}
        <header
          className="flex h-16 min-h-16 shrink-0 items-center border-b border-border bg-surface px-4 lg:px-6"
          data-shell-header="true"
        >
          <div className="flex w-full min-w-0 items-center gap-3 lg:gap-0">
            <MobileNavigation />
            <div className="min-w-0 flex-1">
              <TopBar />
            </div>
          </div>
        </header>

        {/* Main Content Region */}
        <main
          className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-background p-4 lg:p-6"
          data-shell-main="true"
        >
          {children}
        </main>
      </div>
    </div>
    </MenuStatusProvider>
    </MenuPreferencesProvider>
  );
}

