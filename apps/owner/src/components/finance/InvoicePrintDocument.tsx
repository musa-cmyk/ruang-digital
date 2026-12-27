import { E_WALLET_NAME, isEWallet, type BankAccountRead, type BusinessProfileRead, type EWalletRead, type InvoiceItemRead, type InvoiceOverview } from '@ruang-digital/types';
import { QrisCode } from '@ruang-digital/ui/components/qris-code';
import { PrintDocument, PrintTotals } from '@/components/print/PrintDocument';
import { longDate, paymentLink, rupiah } from '@/lib/finance/format';

interface Props { invoice: InvoiceOverview; items: InvoiceItemRead[]; business: BusinessProfileRead | null; bank: BankAccountRead | null; wallets: EWalletRead[] }

export function InvoicePrintDocument({ invoice, items, business, bank, wallets }: Props) {
  const issued = invoice.status === 'ISSUED';
  const paid = Number(invoice.paid);
  const credited = Number(invoice.credited);
  const qris = wallets.find((wallet) => wallet.provider === 'QRIS');
  const notice = invoice.is_practice ? 'Uji coba. Bukan tagihan dan tidak perlu dibayar.' : invoice.status === 'DRAFT' ? 'Draft. Belum menjadi tagihan resmi.' : invoice.status === 'VOID' ? 'Invoice ini sudah dibatalkan dan tidak perlu dibayar.' : undefined;
  return (
    <PrintDocument title="Invoice" recipient={invoice.client_name} business={business} notice={notice} meta={[
      ['Nomor', invoice.invoice_number || 'Belum ada'],
      ['Tanggal', longDate(invoice.issued_at ?? invoice.created_at)],
      ['Jatuh tempo', invoice.due_date ? longDate(invoice.due_date) : 'Belum ditentukan'],
    ]}>
      <table className="mt-[8mm] w-full border-collapse text-[9.5pt] tabular-nums">
        <thead><tr className="border-b-2 border-[#0B1220] text-left"><th className="py-2 pr-3">Pekerjaan</th><th className="py-2 pr-3 text-right">Jumlah</th><th className="py-2 pr-3 text-right">Harga satuan</th><th className="py-2 text-right">Total</th></tr></thead>
        <tbody>{items.map((item) => (
          <tr key={item.id} className="break-inside-avoid border-b border-[#D5DAE1] align-top">
            <td className="py-2.5 pr-3">{item.description}</td>
            <td className="whitespace-nowrap py-2.5 pr-3 text-right">{Number(item.quantity).toLocaleString('id-ID')} {item.unit}</td>
            <td className="whitespace-nowrap py-2.5 pr-3 text-right">{rupiah(item.unit_price)}</td>
            <td className="whitespace-nowrap py-2.5 text-right font-semibold">{rupiah(item.total)}</td>
          </tr>
        ))}</tbody>
      </table>
      <PrintTotals lines={paid + credited > 0 ? [['Total', rupiah(invoice.total)], ...(credited > 0 ? [['Nota kredit', `−${rupiah(credited)}`] as [string, string]] : []), ...(paid > 0 ? [['Sudah dibayar', `−${rupiah(paid)}`] as [string, string]] : [])] : []} total={[invoice.payment_status === 'PAID' ? 'Lunas, sisa' : paid + credited > 0 ? 'Sisa tagihan' : 'Total', invoice.balance]} />
      {issued && Number(invoice.balance) > 0 && (
        <section className="mt-[9mm] break-inside-avoid border-t border-[#0B1220] pt-2">
          <h2 className="text-[10pt] font-bold">Cara bayar</h2>
          <div className="flex items-start justify-between gap-[8mm]">
            <div className="min-w-0">
              <p className="mt-1">Buka tautan ini: <a href={paymentLink(invoice.public_token)} className="break-all font-semibold underline">{paymentLink(invoice.public_token)}</a></p>
              {bank && <p className="mt-1">Atau transfer ke {bank.bank_name} {bank.account_number} a.n. {bank.account_holder_name}.</p>}
              {wallets.filter(isEWallet).map((wallet) => <p key={wallet.provider} className="mt-1">Atau lewat {E_WALLET_NAME[wallet.provider]} {wallet.number} a.n. {wallet.holder_name}.</p>)}
              {qris && <p className="mt-1">Atau pindai QRIS di samping dengan aplikasi bank atau e-wallet, lalu isi {rupiah(invoice.balance)}.</p>}
              {(bank || wallets.length > 0) && <p className="mt-1">Setelah membayar, kirim buktinya kepada kami.</p>}
            </div>
            {qris && <figure className="w-[38mm] shrink-0 text-center"><QrisCode payload={qris.number} label="QRIS" className="w-full" /><figcaption className="text-[8pt] leading-tight">QRIS a.n. {qris.holder_name}</figcaption></figure>}
          </div>
        </section>
      )}
      {invoice.notes && <section className="mt-[6mm] break-inside-avoid border-t border-[#0B1220] pt-2"><h2 className="text-[10pt] font-bold">Catatan</h2><p className="mt-1 whitespace-pre-wrap">{invoice.notes}</p></section>}
    </PrintDocument>
  );
}
