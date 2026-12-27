import type { BusinessProfileRead, QuotationItemRead, QuotationRead, QuotationVersionRead } from '@ruang-digital/types';
import { PrintDocument, PrintTotals } from '@/components/print/PrintDocument';
import { longDate, rupiah } from '@/lib/finance/format';

interface Props {
  quotation: QuotationRead;
  selected: QuotationVersionRead;
  items: QuotationItemRead[];
  referenceName: string;
  business: BusinessProfileRead | null;
}

const quantity = (amount: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(amount);

/** Paper version of a saved quotation. */
export function QuotationPrintDocument({ quotation, selected, items, referenceName, business }: Props) {
  const sections = [
    { title: 'Ruang lingkup', text: selected.scope },
    { title: 'Waktu pengerjaan', text: selected.timeline },
    { title: 'Pembayaran', text: selected.payment_terms },
    { title: 'Revisi dan ketentuan lain', text: selected.revision_terms },
  ].filter((section) => section.text?.trim());
  const meta: Array<[string, string]> = [['Nomor', quotation.quotation_number || 'Belum ada'], ['Versi', String(selected.version_number)], ['Tanggal', longDate(selected.created_at)]];
  if (selected.valid_until) meta.push(['Berlaku sampai', longDate(selected.valid_until)]);
  const lines: Array<[string, string]> = [['Subtotal', rupiah(selected.subtotal)]];
  if (selected.discount > 0) lines.push(['Diskon', `−${rupiah(selected.discount)}`]);
  if (selected.tax > 0) lines.push(['Pajak', rupiah(selected.tax)]);
  return (
    <PrintDocument title="Penawaran" recipient={referenceName} business={business} meta={meta}
      notice={quotation.is_practice ? 'Uji coba. Bukan penawaran resmi.' : selected.status === 'DRAFT' ? 'Draft. Belum diterbitkan resmi dan masih bisa berubah.' : undefined}>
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
        <PrintTotals lines={lines} total={['Total', selected.total]} />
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
    </PrintDocument>
  );
}
