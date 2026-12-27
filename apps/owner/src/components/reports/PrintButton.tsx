'use client';

import { Printer } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';

export function PrintButton({ title }: { title: string }) {
  return <Button variant="outline" onClick={() => {
    const before = document.title;
    document.title = title;
    window.addEventListener('afterprint', () => { document.title = before; }, { once: true });
    window.print();
  }}><Printer aria-hidden="true" />Cetak / Simpan PDF</Button>;
}
