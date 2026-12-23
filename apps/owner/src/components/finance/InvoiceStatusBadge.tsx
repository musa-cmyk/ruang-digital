import { Badge } from '@ruang-digital/ui/components/badge';
import type { InvoicePaymentStatus } from '@ruang-digital/types';
import { INVOICE_STATUS } from '@/lib/finance/format';

export function InvoiceStatusBadge({ status }: { status: InvoicePaymentStatus }) {
  return <Badge variant="outline" className={`whitespace-nowrap ${INVOICE_STATUS[status].tone}`}>{INVOICE_STATUS[status].label}</Badge>;
}
