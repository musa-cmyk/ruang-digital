import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MobileNavigation } from './MobileNavigation';

export interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div
      className="flex h-dvh min-h-screen w-full overflow-hidden bg-background text-foreground"
      data-shell-root="true"
    >
      {/* Sidebar Region (Desktop: 256px / w-64) */}
      <aside
        className="hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto border-r border-border bg-surface lg:flex"
        data-shell-sidebar="true"
        aria-label="Sidebar Navigation"
      >
        <Sidebar />
      </aside>

      {/* Main Region (TopBar + Main Content) */}
      <div
        className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden"
        data-shell-body="true"
      >
        {/* TopBar Region */}
        <header
          className="flex h-14 min-h-14 shrink-0 items-center border-b border-border bg-surface px-4 lg:px-6"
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
  );
}

