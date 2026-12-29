'use server';

import { revalidatePath } from 'next/cache';
import type { PushDevice } from '@ruang-digital/business';
import * as service from './service';

const fresh = <T extends { success: boolean }>(result: T): T => { if (result.success) revalidatePath('/', 'layout'); return result; };
export async function publicKeyAction() { return service.publicKey(); }
export async function saveDeviceAction(device: PushDevice, label: string) { return fresh(await service.saveDevice(device, label)); }
export async function removeDeviceAction(endpoint: string) { return fresh(await service.removeDevice(endpoint)); }
export async function tryDeviceAction(endpoint: string) { return service.tryDevice(endpoint); }
