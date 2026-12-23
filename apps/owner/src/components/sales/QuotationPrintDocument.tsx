import { Logo } from '@ruang-digital/ui/components/logo';
import type { BusinessProfileRead, QuotationItemRead, QuotationRead, QuotationVersionRead } from '@ruang-digital/types';

interface Props {
  quotation: QuotationRead;
  selected: QuotationVersionRead;
  items: QuotationItemRead[];
  referenceName: string;
  business: BusinessProfileRead | null;
}

const rupiah = (amount: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
const quantity = (amount: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(amount);
const longDate = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));

/** Paper version of a saved quotation. Hidden on screen; globals.css shows only this when printing. */
export function QuotationPrintDocument({ quotation, selected, items, referenceName, business }: Props) {
  const isDraft = selected.status === 'DRAFT';
  const sections = [
    { title: 'Ruang lingkup', text: selected.scope },
    { title: 'Waktu pengerjaan', text: selected.timeline },
    { title: 'Pembayaran', text: selected.payment_terms },
    { title: 'Revisi', text: selected.revision_terms },
  ].filter((section) => section.text?.trim());
  const contacts = business ? [business.address, business.whatsapp_number || business.phone, business.email, business.website_url].filter(Boolean) : [];
  return (
    // The repeating table header and footer give every page its top and bottom margin.
    <table data-print-document="true" className="w-full border-collapse text-[10pt] leading-normal text-[#0B1220]">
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
        {isDraft && <p className="mt-[7mm] border border-[#B45309] px-3 py-2 text-[9pt] font-semibold text-[#92400E]">Draft. Belum diterbitkan resmi dan masih bisa berubah.</p>}
        <div className="mt-[9mm] flex items-end justify-between gap-8">
          <div>
            <h1 className="text-[22pt] font-extrabold leading-none tracking-tight">Penawaran</h1>
            <p className="mt-[5mm] text-[8.5pt] text-[#4A5568]">Untuk</p>
            <p className="text-[12pt] font-bold">{referenceName}</p>
          </div>
          <dl className="grid grid-cols-[auto_auto] gap-x-5 gap-y-1 text-[9.5pt]">
            <dt className="text-[#4A5568]">Nomor</dt><dd className="text-right font-semibold">{quotation.quotation_number || 'Belum ada'}</dd>
            <dt className="text-[#4A5568]">Versi</dt><dd className="text-right font-semibold">{selected.version_number}</dd>
            <dt className="text-[#4A5568]">Tanggal</dt><dd className="text-right font-semibold">{longDate(selected.created_at)}</dd>
            {selected.valid_until && <><dt className="text-[#4A5568]">Berlaku sampai</dt><dd className="text-right font-semibold">{longDate(selected.valid_until)}</dd></>}
          </dl>
        </div>
        <table className="mt-[8mm] w-full border-collapse text-[9.5pt] tabular-nums">
          <thead><tr className="border-b-2 border-[#0B1220] text-left">
            <th className="py-2 pr-3">Pekerjaan</th><th className="py-2 pr-3 text-right">Jumlah</th><th className="py-2 pr-3 text-right">Harga satuan</th><th className="py-2 pr-3 text-right">Diskon</th><th className="py-2 text-right">Total</th>
          </tr></thead>
          <tbody>{items.map((item) => (
            <tr key={item.id} className="break-inside-avoid border-b border-[#D5DAE1] align-top">
              <td className="py-2.5 pr-3">{item.description}</td>
              <td className="whitespace-nowrap py-2.5 pr-3 text-right">{quantity(item.quantity)} {item.unit}</td>
              <td className="whitespace-nowrap py-2.5 pr-3 text-right">{rupiah(item.unit_price)}</td>
              <td className="whitespace-nowrap py-2.5 pr-3 text-right">{item.discount ? rupiah(item.discount) : '-'}</td>
              <td className="whitespace-nowrap py-2.5 text-right font-semibold">{rupiah(item.total)}</td>
            </tr>
          ))}</tbody>
        </table>
        {items.length === 0 && <p className="py-3 text-[#4A5568]">Belum ada item.</p>}
        <dl className="ml-auto mt-[4mm] w-[82mm] break-inside-avoid text-[9.5pt] tabular-nums">
          <div className="flex justify-between py-1"><dt>Subtotal</dt><dd>{rupiah(selected.subtotal)}</dd></div>
          {selected.discount > 0 && <div className="flex justify-between py-1"><dt>Diskon</dt><dd>−{rupiah(selected.discount)}</dd></div>}
          {selected.tax > 0 && <div className="flex justify-between py-1"><dt>Pajak</dt><dd>{rupiah(selected.tax)}</dd></div>}
          <div className="mt-1.5 flex items-baseline justify-between bg-[#A8F843] px-3 py-2.5 text-[13pt] font-extrabold"><dt>Total</dt><dd>{rupiah(selected.total)}</dd></div>
        </dl>
        {sections.length > 0 && (
          <div className="mt-[9mm] grid grid-cols-2 gap-x-[10mm] gap-y-[6mm]">
            {sections.map((section) => (
              <section key={section.title} className="break-inside-avoid">
                <h2 className="border-t border-[#0B1220] pt-2 text-[10pt] font-bold">{section.title}</h2>
                <p className="mt-1 whitespace-pre-wrap">{section.text}</p>
              </section>
            ))}
          </div>
        )}
      </td></tr></tbody>
    </table>
  );
}
