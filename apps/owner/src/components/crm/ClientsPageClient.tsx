/**
 * @file apps/owner/src/components/crm/ClientsPageClient.tsx
 * @description Interactive client list, filters, metrics, and actions for Ruang Digital Clients
 */

'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@ruang-digital/ui/components/button';
import { Input } from '@ruang-digital/ui/components/input';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@ruang-digital/ui/components/table';
import type { ClientRead, ClientType, ClientStatus } from '@ruang-digital/types';
import { ClientStatusBadge } from './StatusBadge';
import { EmptyState } from './EmptyState';
import { CreateClientDialog } from './CreateClientDialog';

const CLIENT_TYPE = { COMPANY: 'Perusahaan', INDIVIDUAL: 'Perorangan', ORGANIZATION: 'Organisasi' } as const;

export interface ClientsPageClientProps {
  initialClients: ClientRead[];
}

export function ClientsPageClient({ initialClients }: ClientsPageClientProps) {
  const router = useRouter();
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'ALL' | ClientStatus>('ALL');
  const [typeFilter, setTypeFilter] = React.useState<'ALL' | ClientType>('ALL');

  // Compute metrics
  const totalCount = initialClients.length;
  const activeCount = initialClients.filter((c) => c.status === 'ACTIVE').length;
  const archivedCount = initialClients.filter((c) => c.status === 'ARCHIVED').length;

  // Filter clients
  const filteredClients = React.useMemo(() => {
    return initialClients.filter((client) => {
      if (statusFilter !== 'ALL' && client.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && client.type !== typeFilter) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = client.name.toLowerCase().includes(query);
        const matchEmail = client.email ? client.email.toLowerCase().includes(query) : false;
        const matchPhone = client.phone ? client.phone.toLowerCase().includes(query) : false;
        if (!matchName && !matchEmail && !matchPhone) return false;
      }
      return true;
    });
  }, [initialClients, statusFilter, typeFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Top Action & Compact Metrics */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Compact metrics */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-border bg-surface px-4 py-2.5">
            <span className="text-xs uppercase text-muted-foreground">Total</span>
            <p className="text-xl font-bold text-foreground">{totalCount}</p>
          </div>
          <div className="rounded-lg border border-success/20 bg-success/5 px-4 py-2.5">
            <span className="text-xs uppercase text-success">Aktif</span>
            <p className="text-xl font-bold text-success">{activeCount}</p>
          </div>
          <div className="rounded-lg border border-border bg-muted px-4 py-2.5">
            <span className="text-xs uppercase text-muted-foreground">Diarsipkan</span>
            <p className="text-xl font-bold text-muted-foreground">{archivedCount}</p>
          </div>
        </div>

        <Button onClick={() => setIsCreateOpen(true)} className="shrink-0 self-start sm:self-auto">
          + Tambah klien
        </Button>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari berdasarkan nama, email, atau telepon..."
            className="w-full text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ClientStatus)}
            className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            aria-label="Filter Status"
          >
            <option value="ALL">Semua Status</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="ARCHIVED">ARCHIVED</option>
          </select>

          {/* Type filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | ClientType)}
            className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            aria-label="Filter Tipe"
          >
            <option value="ALL">Semua Tipe</option>
            <option value="COMPANY">COMPANY</option>
            <option value="INDIVIDUAL">INDIVIDUAL</option>
            <option value="ORGANIZATION">ORGANIZATION</option>
          </select>
        </div>
      </div>

      {/* Main Dataset Display */}
      {filteredClients.length === 0 ? (
        <EmptyState
          title="Belum ada client."
          description={
            initialClients.length === 0
              ? 'Daftarkan client pertama Anda untuk mulai mengelola portofolio hubungan bisnis.'
              : 'Tidak ada data client yang cocok dengan filter yang dipilih.'
          }
          actionLabel={initialClients.length === 0 ? '+ Tambah Client' : undefined}
          onAction={initialClients.length === 0 ? () => setIsCreateOpen(true) : undefined}
        />
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden rounded-lg border border-border bg-surface md:block overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border bg-surface/80 hover:bg-surface/80">
                  <TableHead className="w-[28%] text-xs uppercase">Nama</TableHead>
                  <TableHead className="w-[16%] text-xs uppercase">Jenis</TableHead>
                  <TableHead className="w-[24%] text-xs uppercase">Kontak</TableHead>
                  <TableHead className="w-[14%] text-xs uppercase">Status</TableHead>
                  <TableHead className="w-[12%] text-xs uppercase">Diperbarui</TableHead>
                  <TableHead className="w-[6%] text-right text-xs uppercase">Buka</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.map((client) => {
                  const updatedDate = new Date(client.updated_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });

                  return (
                    <TableRow
                      key={client.id}
                      onClick={() => router.push(`/crm/clients/${client.id}`)}
                      className="cursor-pointer border-b border-border/50 hover:bg-surface/60 transition-colors"
                    >
                      <TableCell className="font-medium text-foreground py-3.5">
                        <div className="font-semibold">{client.name}</div>
                        {client.tax_id && (
                          <div className="text-xs text-muted-foreground mt-0.5">
                            NPWP: {client.tax_id}
                          </div>
                        )}
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">
                        {CLIENT_TYPE[client.type]}
                      </TableCell>

                      <TableCell className="text-xs text-foreground">
                        {client.email ? (
                          <div className="truncate max-w-[200px]">{client.email}</div>
                        ) : null}
                        {client.phone ? (
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {client.phone}
                          </div>
                        ) : null}
                        {!client.email && !client.phone && (
                          <span className="text-muted-foreground italic">-</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <ClientStatusBadge status={client.status} />
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">
                        {updatedDate}
                      </TableCell>

                      <TableCell className="text-right">
                        <Link
                          href={`/crm/clients/${client.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center text-xs text-accent-text hover:underline"
                        >
                          Detail
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Stacked Card View */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredClients.map((client) => {
              const updatedDate = new Date(client.updated_at).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              });

              return (
                <div
                  key={client.id}
                  onClick={() => router.push(`/crm/clients/${client.id}`)}
                  className="cursor-pointer rounded-lg border border-border bg-surface p-4 space-y-3 hover:border-border transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-foreground text-sm">{client.name}</h4>
                      <span className="text-xs text-muted-foreground uppercase">
                        {CLIENT_TYPE[client.type]}
                      </span>
                    </div>
                    <ClientStatusBadge status={client.status} />
                  </div>

                  {(client.email || client.phone) && (
                    <div className="border-t border-border/50 pt-2 text-xs space-y-0.5">
                      {client.email && <div className="text-foreground">{client.email}</div>}
                      {client.phone && (
                        <div className="text-muted-foreground text-xs">
                          {client.phone}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-border/50 pt-2 text-xs text-muted-foreground">
                    <span>Updated: {updatedDate}</span>
                    <span className="text-accent-text font-medium">Detail</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Create Dialog */}
      <CreateClientDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
