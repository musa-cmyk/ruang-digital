import { pushMessage, sendPush, type PushDevice, type PushKeys } from '@ruang-digital/business';
import { callDatabase } from './database.ts';

/** The same message as on Telegram, as a notification on every device where the owner switched it on. Never stops the visitor's request. */
export async function pushOwner(text: string, app: string): Promise<void> {
  try {
    const targets = await callDatabase<{ keys: PushKeys; devices: PushDevice[] } | null>('get_push_targets', {});
    if (!targets) return;
    const message = pushMessage(text, app);
    await Promise.all(targets.devices.map(async (device) => {
      const result = await sendPush(device, message, targets.keys, app);
      if (result === 'GONE') await callDatabase('forget_push_device', { p_endpoint: device.endpoint });
      // The address holds a secret of the device, so only the outcome is logged.
      else if (result === 'FAILED') console.error('push_failed');
    }));
  } catch { console.error('push_unavailable'); }
}
