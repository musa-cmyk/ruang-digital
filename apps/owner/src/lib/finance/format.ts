import type { InvoicePaymentStatus, PaymentMethod } from '@ruang-digital/types';

export const rupiah = (amount: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
export const longDate = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));
export const shortDate = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));
/** Date in Jakarta as YYYY-MM-DD, optionally some days ahead. */
export const jakartaDate = (daysAhead = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date(Date.now() + daysAhead * 86_400_000));

export const INVOICE_STATUS: Record<InvoicePaymentStatus, { label: string; tone: string }> = {
  DRAFT: { label: 'Draft', tone: 'border-border bg-muted text-muted-foreground' },
  ISSUED: { label: 'Belum dibayar', tone: 'border-info/40 bg-info/10 text-info' },
  PARTIALLY_PAID: { label: 'Dibayar sebagian', tone: 'border-warning/40 bg-warning/10 text-warning' },
  PAID: { label: 'Lunas', tone: 'border-success/40 bg-success/10 text-success' },
  OVERDUE: { label: 'Lewat jatuh tempo', tone: 'border-danger/40 bg-danger/10 text-danger' },
  VOID: { label: 'Dibatalkan', tone: 'border-border bg-muted text-muted-foreground' },
};
export const PAYMENT_METHOD: Record<PaymentMethod, string> = { BANK_TRANSFER: 'Transfer bank', E_WALLET: 'E-wallet atau QRIS', CASH: 'Tunai', OTHER: 'Lainnya', GATEWAY: 'Otomatis (Midtrans)' };

export const WEBSITE_URL = (process.env.NEXT_PUBLIC_WEBSITE_URL || 'https://ruangdigital-id.pages.dev').replace(/\/$/, '');
export const quotationLink = (token: string) => `${WEBSITE_URL}/penawaran/${token}`;
export const testimonialLink = (token: string) => `${WEBSITE_URL}/testimoni/${token}`;
export const whatsappNumber = (phone?: string | null) => phone?.replace(/\D/g, '').replace(/^0/, '62') ?? '';
export const paymentLink = (token: string) => `${WEBSITE_URL}/bayar/${token}`;
