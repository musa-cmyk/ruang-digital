'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, Pencil, Plus, RotateCcw } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import type { CrmResult, ServicePackageRead, ServicePricingType, ServiceRead } from '@ruang-digital/types';
import {
  archiveServiceAction, archiveServicePackageAction, createServiceAction, createServicePackageAction,
  reactivateServiceAction, reactivateServicePackageAction, updateServiceAction, updateServicePackageAction,
} from '@/lib/sales/actions';
import { PRICING, priceLabel } from '@/lib/sales/price';
import { MoneyInput } from '@/components/form/MoneyInput';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
/** The form is open for a new service, one service, a new package of a service, or one package. */
type Editing = { kind: 'service'; service?: ServiceRead } | { kind: 'package'; serviceId: string; item?: ServicePackageRead } | null;
interface Props { services: ServiceRead[]; packages: ServicePackageRead[] }

export function ServicesClient({ services, packages }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<Editing>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const visible = services.filter((service) => showArchived || !service.archived_at);
  const archivedCount = services.filter((service) => service.archived_at).length + packages.filter((item) => item.archived_at).length;
  const open = (next: Editing) => { setMessage(null); setEditing(next); };

  function run<T>(work: () => Promise<CrmResult<T>>, success: string) {
    setMessage(null);
    start(async () => {
      try {
        const result = await work();
        setMessage({ error: !result.success, text: result.success ? success : result.error.message });
        if (result.success) { setEditing(null); router.refresh(); }
      } catch { setMessage({ error: true, text: 'Koneksi terputus. Muat ulang halaman, lalu periksa hasilnya.' }); }
    });
  }

  function save(values: FormValues) {
    if (editing?.kind === 'service') {
      const input = { name: values.name, category: values.category, pricing_type: values.pricing, starting_price: values.price, estimated_duration_days: values.days, default_revision_cycles: values.revisions, internal_description: values.note };
      const id = editing.service?.id;
      run(() => (id ? updateServiceAction(id, input) : createServiceAction(input)), 'Layanan tersimpan.');
    } else if (editing) {
      const input = { name: values.name, pricing_type: values.pricing, price: values.price, estimated_duration_days: values.days, revision_cycles: values.revisions, internal_description: values.note };
      const id = editing.item?.id;
      run(() => (id ? updateServicePackageAction(id, input) : createServicePackageAction({ ...input, service_id: editing.serviceId })), 'Paket tersimpan.');
    }
  }

  const form = (key: string, initial: Partial<FormValues>, withCategory: boolean) => <ServiceForm key={key} initial={initial} withCategory={withCategory} pending={pending} onSave={save} onCancel={() => open(null)} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button disabled={pending} onClick={() => open({ kind: 'service' })}><Plus aria-hidden="true" />Tambah layanan</Button>
        {archivedCount > 0 && <label className="flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />Tampilkan arsip ({archivedCount})</label>}
      </div>
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}
      {editing?.kind === 'service' && !editing.service && form('new-service', {}, true)}
      {visible.length === 0 && !editing && <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Belum ada layanan. Tambahkan misalnya Pembuatan website, lalu isi paketnya.</p>}
      <ul className="space-y-4">
        {visible.map((service) => {
          const own = packages.filter((item) => item.service_id === service.id && (showArchived || !item.archived_at));
          return (
            <li key={service.id} className="rounded-lg border border-border bg-surface p-4 sm:p-5">
              {editing?.kind === 'service' && editing.service?.id === service.id
                ? form(service.id, { name: service.name, category: service.category, pricing: service.pricing_type, price: service.starting_price, days: service.estimated_duration_days, revisions: service.default_revision_cycles, note: service.internal_description }, true)
                : (
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0"><h2 className="font-semibold text-foreground">{service.name}{service.archived_at && <span className="ml-2 text-sm font-normal text-muted-foreground">Diarsipkan</span>}</h2>
                      <p className="text-sm text-muted-foreground">{service.category}, {priceLabel(service.pricing_type, service.starting_price)}</p>
                      {service.internal_description && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{service.internal_description}</p>}</div>
                    <div className="flex gap-2">
                      {service.archived_at
                        ? <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => reactivateServiceAction(service.id), 'Layanan aktif lagi.')}><RotateCcw aria-hidden="true" />Aktifkan</Button>
                        : <><Button variant="outline" size="sm" disabled={pending} onClick={() => open({ kind: 'service', service })}><Pencil aria-hidden="true" />Ubah</Button>
                          <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => archiveServiceAction(service.id), 'Layanan diarsipkan.')}><Archive aria-hidden="true" />Arsipkan</Button></>}
                    </div>
                  </div>
                )}
              {(own.length > 0 || !service.archived_at) && (
                <div className="mt-4 border-t border-border pt-3">
                  <ul>
                    {own.map((item) => (
                      <li key={item.id} className="border-b border-border/70 py-3 last:border-0">
                        {editing?.kind === 'package' && editing.item?.id === item.id
                          ? form(item.id, { name: item.name, pricing: item.pricing_type, price: item.price, days: item.estimated_duration_days, revisions: item.revision_cycles, note: item.internal_description }, false)
                          : (
                            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                              <div><p className="font-medium text-foreground">{item.name}{item.archived_at && <span className="ml-2 font-normal text-muted-foreground">Diarsipkan</span>}</p>
                                <p className="text-muted-foreground">{priceLabel(item.pricing_type, item.price)}{item.estimated_duration_days ? `, ${item.estimated_duration_days} hari` : ''}, {item.revision_cycles} kali revisi</p></div>
                              <div className="flex gap-1">
                                {item.archived_at
                                  ? !service.archived_at && <Button variant="ghost" size="icon" disabled={pending} aria-label={`Aktifkan paket ${item.name}`} onClick={() => run(() => reactivateServicePackageAction(item.id), 'Paket aktif lagi.')}><RotateCcw aria-hidden="true" /></Button>
                                  : <><Button variant="ghost" size="icon" disabled={pending} aria-label={`Ubah paket ${item.name}`} onClick={() => open({ kind: 'package', serviceId: service.id, item })}><Pencil aria-hidden="true" /></Button>
                                    <Button variant="ghost" size="icon" disabled={pending} aria-label={`Arsipkan paket ${item.name}`} onClick={() => run(() => archiveServicePackageAction(item.id), 'Paket diarsipkan.')}><Archive aria-hidden="true" /></Button></>}
                              </div>
                            </div>
                          )}
                      </li>
                    ))}
                  </ul>
                  {editing?.kind === 'package' && !editing.item && editing.serviceId === service.id
                    ? form(`new-${service.id}`, { revisions: service.default_revision_cycles }, false)
                    : !service.archived_at && <Button variant="ghost" size="sm" disabled={pending} onClick={() => open({ kind: 'package', serviceId: service.id })}><Plus aria-hidden="true" />Tambah paket</Button>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface FormValues { name: string; category: string; pricing: ServicePricingType; price: number | null; days: number | null; revisions: number; note: string | null }

function ServiceForm({ initial, withCategory, pending, onSave, onCancel }: { initial: Partial<FormValues>; withCategory: boolean; pending: boolean; onSave: (values: FormValues) => void; onCancel: () => void }) {
  const [pricing, setPricing] = useState<ServicePricingType>(initial.pricing ?? 'STARTING_FROM');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? '').trim();
    const number = (name: string) => (text(name) ? Number(text(name)) : null);
    onSave({ name: text('name'), category: text('category'), pricing, price: pricing === 'REQUEST_QUOTATION' ? null : number('price'), days: number('days'), revisions: number('revisions') ?? 0, note: text('note') || null });
  }
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2">
      <label className={`text-sm text-muted-foreground ${withCategory ? '' : 'sm:col-span-2'}`}>{withCategory ? 'Nama layanan' : 'Nama paket'}<input autoFocus name="name" required maxLength={150} defaultValue={initial.name} className={field} /></label>
      {withCategory && <label className="text-sm text-muted-foreground">Kategori<input name="category" required maxLength={80} defaultValue={initial.category} placeholder="Website" className={field} /></label>}
      <label className="text-sm text-muted-foreground">Cara menentukan harga<select value={pricing} onChange={(e) => setPricing(e.target.value as ServicePricingType)} className={field}>{Object.entries(PRICING).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      {pricing !== 'REQUEST_QUOTATION' && <label className="text-sm text-muted-foreground">Harga (Rp)<MoneyInput name="price" required defaultValue={initial.price ?? ''} className={field} /></label>}
      <label className="text-sm text-muted-foreground">Lama pengerjaan (hari, boleh kosong)<input name="days" type="number" min="1" step="1" defaultValue={initial.days ?? ''} className={field} /></label>
      <label className="text-sm text-muted-foreground">Jatah revisi<input name="revisions" type="number" required min="0" step="1" defaultValue={initial.revisions ?? 3} className={field} /></label>
      <label className="text-sm text-muted-foreground sm:col-span-2">Catatan untukmu sendiri (boleh kosong)<textarea name="note" rows={2} maxLength={2000} defaultValue={initial.note ?? ''} className={field} /></label>
      <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan'}</Button><Button type="button" variant="outline" disabled={pending} onClick={onCancel}>Batal</Button></div>
    </form>
  );
}
