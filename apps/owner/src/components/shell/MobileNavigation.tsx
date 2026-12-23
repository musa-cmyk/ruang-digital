'use client';

import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '@ruang-digital/ui/components/sheet';
import { Sidebar } from './Sidebar';

export function MobileNavigation() {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden shrink-0">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-9 px-3 text-sm font-medium"
            aria-label="Buka menu navigasi"
          >
            <Menu aria-hidden="true" />
            Menu
          </Button>
        </SheetTrigger>

        <SheetContent className="p-0">
          <SheetTitle className="sr-only">Navigasi</SheetTitle>
          <SheetDescription className="sr-only">
            Navigasi utama Ruang Digital.
          </SheetDescription>

          <div className="relative flex h-full flex-col overflow-hidden">
            {/* Visible close control positioned in brand bar area */}
            <div className="absolute right-3 top-3.5 z-10">
              <SheetClose asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="size-9 p-0"
                  aria-label="Tutup navigasi"
                >
                  <X aria-hidden="true" />
                </Button>
              </SheetClose>
            </div>

            {/* Scrollable navigation body reusing existing Sidebar */}
            <div className="flex-1 min-h-0 overflow-y-auto">
              <Sidebar onNavigate={() => setOpen(false)} />
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
