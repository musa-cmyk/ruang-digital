'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@ruang-digital/ui/components/button';
import type { ClientRead, LeadRead, QuotationRead, QuotationVersionRead } from '@ruang-digital/types';
import { PracticeBadge, PracticeCheckbox } from '@/components/finance/PracticeMark';
import { createQuotationAction, markQuotationPracticeAction } from '@/lib/sales/actions';
import { quotationStatus } from '@/lib/sales/labels';

interface Props {
  rows: Array<{ quotation: QuotationRead; latestVersion: QuotationVersionRead | null }>;
  clients: ClientRead[];
  leads: LeadRead[];
  clientsLoaded: boolean;
  leadsLoaded: boolean;
  initialClientId?: string;
  initialLeadId?: string;
}

export function QuotationListClient({ rows, clients, leads, clientsLoaded, leadsLoaded, initialClientId, initialLeadId }: Props) {
  const router = useRouter();
  const [source, setSource] = React.useState<'CLIENT' | 'LEAD'>(initialLeadId ? 'LEAD' : 'CLIENT');
  const [referenceId, setReferenceId] = React.useState(initialLeadId ?? initialClientId ?? '');
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState('');
  const [practice, setPractice] = React.useState(false);
  const [search, setSearch] = React.useState('');

  // Historical names remain searchable after CRM archival. Only eligible
  // sources appear in the draft creation selector.
  const options = source === 'CLIENT'
    ? clients.filter((client) => client.status === 'ACTIVE')
    : leads.filter((lead) => !lead.archived_at);
  // A temporary lead-list failure must not block creating a quotation for a client,
  // and vice versa. Keep the two CRM dependencies isolated.
  const canCreate = source === 'CLIENT' ? clientsLoaded : leadsLoaded;
  const visible = rows.filter(({ quotation }) => {
    const reference = clients.find((c) => c.id === quotation.client_id)?.name ||
      leads.find((l) => l.id === quotation.lead_id)?.title || '';
    const key = `${quotation.quotation_number || 'DRAFT'} ${reference}`.toLowerCase();
    return key.includes(search.toLowerCase());
  }).sort((a, b) => Number(a.quotation.is_practice) - Number(b.quotation.is_practice));
  const real = rows.filter((row) => !row.quotation.is_practice);

  function createDraft(event: React.FormEvent) {
    event.preventDefault();
    if (!referenceId) {
      setError('Pilih klien atau lead dulu.');
      return;
    }
    setError('');
    startTransition(async () => {
      try {
        const result = await createQuotationAction(source === 'CLIENT'
          ? { client_id: referenceId }
          : { lead_id: referenceId });
        if (!result.success) {
          setError(result.error.message);
          return;
        }
        if (practice) await markQuotationPracticeAction(result.data.quotation.id, true);
        router.push(`/sales/quotations/${result.data.quotation.id}`);
        router.refresh();
      } catch {
        setError('Koneksi gagal. Segarkan daftar untuk memastikan draft belum dibuat sebelum mencoba kembali.');
      }
    });
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="text-xs text-muted-foreground">Total penawaran</div>
          <div className="mt-1 text-2xl font-semibold text-foreground">{real.length}</div>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="text-xs text-muted-foreground">Masih draft</div>
          <div className="mt-1 text-2xl font-semibold text-foreground">{real.filter((r) => r.latestVersion?.status === 'DRAFT').length}</div>
        </div>
        <div className="col-span-2 rounded-lg border border-border bg-surface p-4 sm:col-span-1">
          <div className="text-xs text-muted-foreground">Sudah terbit</div>
          <div className="mt-1 text-2xl font-semibold text-foreground">{real.filter((r) => r.quotation.quotation_number).length}</div>
        </div>
      </div>

      <form onSubmit={createDraft} className="space-y-3 rounded-lg border border-border bg-surface p-4">
        <h2 className="text-base font-semibold text-foreground">Buat draft penawaran</h2>
        <label className="block text-sm text-muted-foreground">Untuk
          <select value={source} onChange={(e) => { setSource(e.target.value as 'CLIENT' | 'LEAD'); setReferenceId(''); setError(''); }}
            className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-foreground">
            <option value="CLIENT">Klien</option><option value="LEAD">Lead</option>
          </select>
        </label>
        {!canCreate ? (
          <p role="alert" className="text-sm text-warning">Daftar {source === 'CLIENT' ? 'klien' : 'lead'} belum dapat dimuat. Gunakan sumber yang tersedia atau muat ulang halaman.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-[minmax(160px,2fr)_auto] sm:items-end">
            <label className="text-sm text-muted-foreground">{source === 'CLIENT' ? 'Klien' : 'Lead'}
              <select value={referenceId} onChange={(e) => setReferenceId(e.target.value)} required
                className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-foreground">
                <option value="">{source === 'CLIENT' ? 'Pilih klien' : 'Pilih lead'}</option>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>{'name' in o ? o.name : o.title}</option>
                ))}
              </select>
            </label>
            <Button disabled={isPending || options.length === 0} type="submit">
              {isPending ? 'Membuat...' : 'Buat draft'}
            </Button>
          </div>
        )}
        <PracticeCheckbox checked={practice} onChange={setPractice} />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {canCreate && options.length === 0 && (
          <p className="text-sm text-muted-foreground">Belum ada {source === 'CLIENT' ? 'klien' : 'lead'}. Tambahkan dulu di menu {source === 'CLIENT' ? 'Clients' : 'Leads'}.</p>
        )}
      </form>

      <div className="rounded-lg border border-border bg-surface p-4">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="font-semibold text-foreground">Daftar penawaran</h2>
          <input aria-label="Cari penawaran" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor atau klien" className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground" />
        </div>
        {!visible.length ? <p className="text-sm text-muted-foreground">Tidak ada penawaran yang cocok.</p> : (
          <div className="space-y-2">
            {visible.map(({ quotation, latestVersion }) => (
              <Link key={quotation.id} href={`/sales/quotations/${quotation.id}`}
                className="flex flex-col gap-2 rounded-md border border-border px-4 py-3 transition-colors hover:bg-background sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="font-semibold text-foreground">{quotation.quotation_number || 'Penawaran baru'} {quotation.is_practice && <PracticeBadge />}</div>
                  <div className="text-xs text-muted-foreground">{clients.find((c) => c.id === quotation.client_id)?.name ||
                    leads.find((l) => l.id === quotation.lead_id)?.title || 'Penerima tidak ditemukan'}, {new Date(quotation.created_at).toLocaleDateString('id-ID')}</div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="rounded-full border border-border px-2 py-1 text-xs text-muted-foreground">
                    {latestVersion ? `${quotationStatus(latestVersion.status)}, versi ${latestVersion.version_number}` : 'Tanpa versi'}
                  </span>
                  <span className="font-semibold text-foreground">{latestVersion ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 2 }).format(latestVersion.total) : '—'}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
