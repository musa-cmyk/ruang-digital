import * as React from 'react';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@ruang-digital/ui/components/table';
import { DataTableState } from '@/components/data';

export const CLIENT_TABLE_COLUMNS = [
  { id: 'name', label: 'Nama Client' },
  { id: 'pic', label: 'Kontak Utama' },
  { id: 'email', label: 'Email' },
  { id: 'phone', label: 'Telepon' },
  { id: 'notes', label: 'Catatan' },
  { id: 'created_at', label: 'Terdaftar' },
] as const;

export function ClientsTable() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {CLIENT_TABLE_COLUMNS.map((col) => (
            <TableHead key={col.id}>{col.label}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell colSpan={CLIENT_TABLE_COLUMNS.length} className="p-0">
            <DataTableState
              status="empty"
              title="Belum ada data client."
              description="Data client akan tampil di sini setelah tersedia."
            />
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}
