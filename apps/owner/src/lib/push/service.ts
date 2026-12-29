/**
 * @file apps/owner/src/lib/push/service.ts
 * @description Native notifications on the owner's phones and laptops. The site sends them; this app only keeps the devices and sends a try-out.
 */

import { isPushEndpoint, makePushKeys, sendPush, type PushDevice, type PushKeys } from '@ruang-digital/business';
import type { CrmResult, PushDeviceRead } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { WEBSITE_URL } from '../finance/format';
import { createClient } from '../supabase/server';

export type Device = Pick<PushDeviceRead, 'id' | 'label' | 'endpoint' | 'created_at'>;
const failed = (message: string) => ({ success: false, error: { code: 'DATABASE_ERROR', message } }) as const;
const AGAIN = 'Belum tersimpan. Coba lagi sebentar.';

async function open() {
  const supabase = await createClient();
  return { supabase, owner: await getAuthorizedWorkspace(supabase) };
}

export async function listDevices(): Promise<CrmResult<Device[]>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('push_devices').select('id, label, endpoint, created_at').eq('workspace_id', owner.data.workspaceId).order('created_at', { ascending: false });
  return error ? failed('Daftar perangkat belum bisa dimuat.') : { success: true, data };
}

/** The key a browser needs to subscribe. Made once, the first time it is asked for. */
export async function publicKey(): Promise<CrmResult<string>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const known = await supabase.rpc('ensure_push_keys', { p_public: null, p_private: null });
  if (known.error) return failed(AGAIN);
  if (known.data) return { success: true, data: known.data };
  const keys = await makePushKeys(), made = await supabase.rpc('ensure_push_keys', { p_public: keys.public_key, p_private: keys.private_key });
  return made.error || !made.data ? failed(AGAIN) : { success: true, data: made.data };
}

export async function saveDevice(device: PushDevice, label: string): Promise<CrmResult<null>> {
  if (!isPushEndpoint(device?.endpoint) || typeof device.p256dh !== 'string' || typeof device.auth !== 'string') return failed('Browser ini memakai layanan notifikasi yang belum dikenal. Coba Chrome atau Edge.');
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { error } = await supabase.rpc('save_push_device', { p_endpoint: device.endpoint, p_p256dh: device.p256dh, p_auth: device.auth, p_label: String(label).slice(0, 60) || 'Perangkat' });
  return error ? failed(AGAIN) : { success: true, data: null };
}

export async function removeDevice(endpoint: string): Promise<CrmResult<null>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { error } = await supabase.from('push_devices').delete().eq('workspace_id', owner.data.workspaceId).eq('endpoint', String(endpoint));
  return error ? failed(AGAIN) : { success: true, data: null };
}

/** Goes the same way as a real one: through the push service, to this one device. */
export async function tryDevice(endpoint: string): Promise<CrmResult<null>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.rpc('get_my_push_targets');
  const targets = data as { keys: PushKeys; devices: PushDevice[] } | null, device = targets?.devices.find((item) => item.endpoint === endpoint);
  if (error || !targets || !device) return failed('Perangkat ini belum terdaftar. Matikan, lalu nyalakan lagi.');
  const result = await sendPush(device, { title: 'Notifikasi sudah menyala', body: 'Kabar pesanan, pembayaran, dan ulasan muncul seperti ini.', path: '/notifications' }, targets.keys, WEBSITE_URL);
  if (result === 'GONE') await removeDevice(endpoint);
  return result === 'OK' ? { success: true, data: null } : failed(result === 'GONE' ? 'Izinnya sudah tidak berlaku. Nyalakan lagi.' : 'Contohnya belum terkirim. Coba lagi sebentar.');
}
