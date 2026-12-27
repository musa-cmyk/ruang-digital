/**
 * @file apps/owner/src/lib/settings/actions.ts
 * @description Next.js Server Action entry points for Ruang Digital Business Settings
 */

'use server';

import type {
  BusinessSettingsSnapshot,
  BusinessSettingsResult,
  SaveBusinessProfileInput,
  UpdateWorkspaceBusinessSettingsInput,
  CreateBankAccountInput,
  UpdateBankAccountInput,
  BankAccountRead,
  BusinessProfileRead,
  WorkspaceBusinessSettings,
} from '@ruang-digital/types';
import { revalidatePath } from 'next/cache';
import type { CrmResult, SaveEWalletInput } from '@ruang-digital/types';
import * as service from './service';
import { saveEWallet, setEWalletShown } from './wallets';

export async function setEWalletShownAction(provider: SaveEWalletInput['provider'], shown: boolean): Promise<CrmResult<null>> {
  const result = await setEWalletShown(provider, shown);
  if (result.success) revalidatePath('/settings');
  return result;
}

export async function saveEWalletAction(input: SaveEWalletInput): Promise<CrmResult<null>> {
  const result = await saveEWallet(input);
  if (result.success) revalidatePath('/settings');
  return result;
}

export async function getBusinessSettingsSnapshotAction(): Promise<
  BusinessSettingsResult<BusinessSettingsSnapshot>
> {
  return service.getBusinessSettingsSnapshot();
}

export async function saveBusinessProfileAction(
  input: SaveBusinessProfileInput
): Promise<BusinessSettingsResult<BusinessProfileRead>> {
  return service.saveBusinessProfile(input);
}

export async function updateWorkspaceBusinessSettingsAction(
  input: UpdateWorkspaceBusinessSettingsInput
): Promise<BusinessSettingsResult<WorkspaceBusinessSettings>> {
  return service.updateWorkspaceBusinessSettings(input);
}

export async function createBankAccountAction(
  input: CreateBankAccountInput
): Promise<BusinessSettingsResult<BankAccountRead>> {
  return service.createBankAccount(input);
}

export async function updateBankAccountAction(
  id: string,
  input: UpdateBankAccountInput
): Promise<BusinessSettingsResult<BankAccountRead>> {
  return service.updateBankAccount(id, input);
}

export async function archiveBankAccountAction(
  id: string
): Promise<BusinessSettingsResult<{ id: string; status: 'ARCHIVED' }>> {
  return service.archiveBankAccount(id);
}

export async function setDefaultBankAccountAction(
  id: string
): Promise<BusinessSettingsResult<BankAccountRead>> {
  return service.setDefaultBankAccount(id);
}
