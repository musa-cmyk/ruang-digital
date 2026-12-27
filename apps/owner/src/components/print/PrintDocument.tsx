import type { ReactNode } from 'react';
import { Logo } from '@ruang-digital/ui/components/logo';
import type { BusinessProfileRead } from '@ruang-digital/types';
import { rupiah } from '@/lib/finance/format';

interface Props {
  title: string;
  recipient?: string;
  meta: Array<[label: string, value: string]>;
  business: BusinessProfileRead | null;
  notice?: string;
  children: ReactNode;
}

/** A4 letterhead. Hidden on screen; globals.css shows only this when printing. */
export function PrintDocument({ title, recipient, meta, business, notice, children }: Props) {
  const contacts = business ? [business.address, business.whatsapp_number || business.phone, business.email, business.website_url].filter(Boolean) : [];
  return (
    // The repeating table header and footer give every page its top and bottom margin.
    <table data-print-document="true" translate="no" className="w-full border-collapse text-[10pt] leading-normal text-[#0B1220]">
      <thead><tr><td className="h-[14mm]" /></tr></thead>
      <tfoot><tr><td className="h-[14mm]" /></tr></tfoot>
      <tbody><tr><td className="px-[16mm] align-top">
        <header className="flex items-start justify-between gap-8">
          <Logo className="h-[19mm] w-auto shrink-0 text-[#061221]" />
          {business && (
            <address className="max-w-[75mm] text-right text-[8.5pt] not-italic text-[#4A5568]">
              <strong className="block text-[#0B1220]">{business.legal_name || business.business_name}</strong>
              {contacts.map((line) => <span key={line} className="block">{line}</span>)}
              {business.tax_id && <span className="block">NPWP {business.tax_id}</span>}
            </address>
          )}
        </header>
        {notice && <p className="mt-[7mm] border border-[#B45309] px-3 py-2 text-[9pt] font-semibold text-[#92400E]">{notice}</p>}
        <div className="mt-[9mm] flex items-end justify-between gap-8">
          <div>
            <h1 className="text-[22pt] font-extrabold leading-none tracking-tight">{title}</h1>
            {recipient && <><p className="mt-[5mm] text-[8.5pt] text-[#4A5568]">Untuk</p>
            <p className="text-[12pt] font-bold">{recipient}</p></>}
          </div>
          <dl className="grid grid-cols-[auto_auto] gap-x-5 gap-y-1 text-[9.5pt]">
            {meta.map(([label, value]) => <div key={label} className="contents"><dt className="text-[#4A5568]">{label}</dt><dd className="text-right font-semibold">{value}</dd></div>)}
          </dl>
        </div>
        {children}
      </td></tr></tbody>
    </table>
  );
}

export function PrintTotals({ lines, total }: { lines: Array<[label: string, value: string]>; total: [label: string, amount: number] }) {
  return (
    <dl className="ml-auto mt-[4mm] w-[82mm] break-inside-avoid text-[9.5pt] tabular-nums">
      {lines.map(([label, value]) => <div key={label} className="flex justify-between py-1"><dt>{label}</dt><dd>{value}</dd></div>)}
      <div className="mt-1.5 flex items-baseline justify-between bg-[#A8F843] px-3 py-2.5 text-[13pt] font-extrabold"><dt>{total[0]}</dt><dd>{rupiah(total[1])}</dd></div>
    </dl>
  );
}
