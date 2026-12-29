'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff, Send, Trash2 } from 'lucide-react';
import { fromUrl64, type PushDevice } from '@ruang-digital/business';
import type { CrmResult } from '@ruang-digital/types';
import { Button } from '@ruang-digital/ui/components/button';
import { shortDate } from '@/lib/finance/format';
import { publicKeyAction, removeDeviceAction, saveDeviceAction, tryDeviceAction } from '@/lib/push/actions';
import type { Device } from '@/lib/push/service';

type Here = 'checking' | 'off' | 'on' | 'blocked' | 'install' | 'unsupported';

/** "Chrome di Windows": enough to tell a phone from a laptop. */
function deviceName(): string {
  const agent = navigator.userAgent;
  const browser = /Edg\//.test(agent) ? 'Edge' : /SamsungBrowser/.test(agent) ? 'Samsung Internet' : /OPR\//.test(agent) ? 'Opera' : /Firefox/.test(agent) ? 'Firefox' : /Chrome/.test(agent) ? 'Chrome' : 'Safari';
  const system = /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iPhone' : /Windows/.test(agent) ? 'Windows' : /Mac/.test(agent) ? 'Mac' : /Linux/.test(agent) ? 'Linux' : 'perangkat ini';
  return `${browser} di ${system}`;
}
const read = (subscription: PushSubscription): PushDevice => { const { keys } = subscription.toJSON(); return { endpoint: subscription.endpoint, p256dh: keys?.p256dh ?? '', auth: keys?.auth ?? '' }; };

/** The switch belongs to this device: the browser gives permission per device, and can take it back. */
export function PushSection({ devices }: { devices: Device[] }) {
  const [here, setHere] = useState<Here>('checking');
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const known = endpoint !== null && devices.some((device) => device.endpoint === endpoint);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { setHere(/iPhone|iPad/.test(navigator.userAgent) ? 'install' : 'unsupported'); return; }
    if (Notification.permission === 'denied') { setHere('blocked'); return; }
    void navigator.serviceWorker.getRegistration('/').then((registration) => registration?.pushManager.getSubscription()).then((subscription) => { setEndpoint(subscription?.endpoint ?? null); setHere(subscription ? 'on' : 'off'); }).catch(() => setHere('off'));
  }, []);

  async function work(run: () => Promise<string>) {
    setBusy(true); setMessage(null);
    try { setMessage({ error: false, text: await run() }); } catch (error) { setMessage({ error: true, text: error instanceof Error && error.name === 'Error' ? error.message : 'Belum berhasil. Periksa koneksi, lalu coba lagi.' }); }
    setBusy(false);
  }
  const need = <T,>(result: CrmResult<T>): T => { if (!result.success) throw new Error(result.error.message); return result.data; };

  const turnOn = () => work(async () => {
    if ((await Notification.requestPermission()) !== 'granted') { if (Notification.permission === 'denied') setHere('blocked'); throw new Error('Izinnya belum diberikan. Tekan lagi, lalu pilih Izinkan.'); }
    const key = need(await publicKeyAction());
    await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
    const registration = await navigator.serviceWorker.ready;
    // One left from other keys would refuse the new ones.
    await (await registration.pushManager.getSubscription())?.unsubscribe();
    const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromUrl64(key) });
    need(await saveDeviceAction(read(subscription), deviceName()));
    setEndpoint(subscription.endpoint); setHere('on');
    need(await tryDeviceAction(subscription.endpoint));
    return 'Sudah menyala. Satu contoh baru saja dikirim ke perangkat ini.';
  });
  const turnOff = () => work(async () => {
    const subscription = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
    if (subscription) { need(await removeDeviceAction(subscription.endpoint)); await subscription.unsubscribe(); }
    setEndpoint(null); setHere('off');
    return 'Notifikasi di perangkat ini dimatikan.';
  });

  return (
    <div className="space-y-4 text-sm text-muted-foreground">
      {here === 'install' && <p>Di iPhone, pasang dulu aplikasinya: tekan Bagikan, pilih Tambah ke Layar Utama, lalu buka dari ikonnya.</p>}
      {here === 'unsupported' && <p>Browser ini tidak bisa menerima notifikasi. Coba Chrome atau Edge.</p>}
      {here === 'blocked' && <p className="text-warning">Notifikasinya sedang diblokir di perangkat ini. Tekan ikon di kiri alamat situs, izinkan Notifikasi, lalu muat ulang halaman.</p>}
      {(here === 'off' || (here === 'on' && !known)) && <Button disabled={busy} onClick={() => void turnOn()}><Bell aria-hidden="true" />{busy ? 'Menyalakan...' : 'Nyalakan di perangkat ini'}</Button>}
      {here === 'on' && known && <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={() => void work(async () => { need(await tryDeviceAction(endpoint!)); return 'Contohnya dikirim.'; })}><Send aria-hidden="true" />Kirim contoh</Button><Button variant="ghost" disabled={busy} onClick={() => void turnOff()}><BellOff aria-hidden="true" />Matikan di sini</Button></div>}
      {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? 'text-danger' : 'text-success'}>{message.text}</p>}
      {devices.length > 0 && <ul className="divide-y divide-border rounded-lg border border-border">{devices.map((device) => (
        <li key={device.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
          <span><span className="font-medium text-foreground">{device.label}</span>{device.endpoint === endpoint && <>, <span>perangkat ini</span></>}<span className="block">{`Sejak ${shortDate(device.created_at)}`}</span></span>
          {device.endpoint !== endpoint && <Button size="sm" variant="ghost" className="text-danger" disabled={busy} aria-label={`Hapus ${device.label}`} onClick={() => void work(async () => { need(await removeDeviceAction(device.endpoint)); return `${device.label} dihapus.`; })}><Trash2 aria-hidden="true" /></Button>}
        </li>
      ))}</ul>}
    </div>
  );
}
