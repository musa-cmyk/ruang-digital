'use client';

/**
 * @file apps/owner/src/components/settings/BankAccountsSection.tsx
 * @description Bank Accounts section with Add, Edit, Set-Default, and Archive capabilities for Ruang Digital Owner application
 */

import * as React from 'react';
import { useRouter } from 'next/navigation';
import type {
  BankAccountRead,
  CreateBankAccountInput,
  UpdateBankAccountInput,
} from '@ruang-digital/types';
import {
  createBankAccountAction,
  updateBankAccountAction,
  setDefaultBankAccountAction,
  archiveBankAccountAction,
} from '@/lib/settings/actions';
import { Badge } from '@ruang-digital/ui/components/badge';
import { Button } from '@ruang-digital/ui/components/button';
import { Input } from '@ruang-digital/ui/components/input';
import { Label } from '@ruang-digital/ui/components/label';

export interface BankAccountsSectionProps {
  accounts: BankAccountRead[];
}

interface AddBankFormState {
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  branch: string;
  is_default: boolean;
}

interface EditBankFormState {
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  branch: string;
}

const INITIAL_ADD_FORM_STATE: AddBankFormState = {
  bank_name: '',
  account_number: '',
  account_holder_name: '',
  branch: '',
  is_default: false,
};

const INITIAL_EDIT_FORM_STATE: EditBankFormState = {
  bank_name: '',
  account_number: '',
  account_holder_name: '',
  branch: '',
};

export function BankAccountsSection({ accounts }: BankAccountsSectionProps) {
  const router = useRouter();

  // Add Form State
  const [isFormOpen, setIsFormOpen] = React.useState<boolean>(false);
  const [formData, setFormData] = React.useState<AddBankFormState>(INITIAL_ADD_FORM_STATE);

  // Edit Form State
  const [editingAccountId, setEditingAccountId] = React.useState<string | null>(null);
  const [editFormData, setEditFormData] = React.useState<EditBankFormState>(INITIAL_EDIT_FORM_STATE);

  // Set-Default Action State
  const [settingDefaultId, setSettingDefaultId] = React.useState<string | null>(null);

  // Archive Action State
  const [confirmingArchiveId, setConfirmingArchiveId] = React.useState<string | null>(null);
  const [archivingAccountId, setArchivingAccountId] = React.useState<string | null>(null);

  // Submission & Feedback States
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const isAnyActionPending =
    isSubmitting || settingDefaultId !== null || archivingAccountId !== null;

  // Handlers for Add Form
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage(null);
    if (successMessage) setSuccessMessage(null);
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked: boolean = e.target.checked;
    setFormData((prev) => ({ ...prev, is_default: isChecked }));
    if (errorMessage) setErrorMessage(null);
    if (successMessage) setSuccessMessage(null);
  };

  const handleCancelAdd = () => {
    setIsFormOpen(false);
    setFormData(INITIAL_ADD_FORM_STATE);
    setErrorMessage(null);
  };

  const handleAddSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const payload: CreateBankAccountInput = {
      bank_name: formData.bank_name.trim(),
      account_number: formData.account_number.trim(),
      account_holder_name: formData.account_holder_name.trim(),
      branch: formData.branch.trim() || undefined,
      is_default: Boolean(formData.is_default),
    };

    try {
      const result = await createBankAccountAction(payload);

      if (!result.success) {
        const { code, message } = result.error;
        if (code === 'MFA_REQUIRED') {
          setErrorMessage('Verifikasi MFA diperlukan sebelum menambah rekening.');
        } else if (code === 'BANK_DEFAULT_INVARIANT') {
          setErrorMessage(
            message || 'Hanya satu rekening aktif yang dapat dijadikan rekening utama.'
          );
        } else if (code === 'VALIDATION_ERROR') {
          setErrorMessage(message || 'Harap periksa kembali input data rekening.');
        } else if (code === 'UNAUTHORIZED') {
          setErrorMessage('Anda tidak memiliki wewenang untuk menambah rekening.');
        } else {
          setErrorMessage('Gagal menambahkan rekening bank. Silakan coba kembali beberapa saat lagi.');
        }
        setIsSubmitting(false);
        return;
      }

      setSuccessMessage('Rekening bank berhasil ditambahkan.');
      setFormData(INITIAL_ADD_FORM_STATE);
      setIsFormOpen(false);
      setIsSubmitting(false);
      router.refresh();
    } catch {
      setErrorMessage('Terjadi kesalahan jaringan atau sistem. Silakan coba kembali.');
      setIsSubmitting(false);
    }
  };

  // Handlers for Edit Form
  const handleStartEdit = (account: BankAccountRead) => {
    setIsFormOpen(false);
    setConfirmingArchiveId(null);
    setEditingAccountId(account.id);
    setEditFormData({
      bank_name: account.bank_name,
      account_number: account.account_number,
      account_holder_name: account.account_holder_name,
      branch: account.branch || '',
    });
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleCancelEdit = () => {
    setEditingAccountId(null);
    setEditFormData(INITIAL_EDIT_FORM_STATE);
    setErrorMessage(null);
  };

  const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage(null);
    if (successMessage) setSuccessMessage(null);
  };

  const handleEditSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
    targetAccountId: string
  ) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const payload: UpdateBankAccountInput = {
      bank_name: editFormData.bank_name.trim(),
      account_number: editFormData.account_number.trim(),
      account_holder_name: editFormData.account_holder_name.trim(),
      branch: editFormData.branch.trim() || null,
    };

    try {
      const result = await updateBankAccountAction(targetAccountId, payload);

      if (!result.success) {
        const { code, message } = result.error;
        if (code === 'MFA_REQUIRED') {
          setErrorMessage('Verifikasi MFA diperlukan sebelum mengubah rekening.');
        } else if (code === 'NOT_FOUND') {
          setErrorMessage(message || 'Rekening bank tidak ditemukan.');
        } else if (code === 'BANK_DEFAULT_INVARIANT') {
          setErrorMessage(
            message || 'Hanya satu rekening aktif yang dapat dijadikan rekening utama.'
          );
        } else if (code === 'VALIDATION_ERROR') {
          setErrorMessage(message || 'Harap periksa kembali input data rekening.');
        } else if (code === 'UNAUTHORIZED') {
          setErrorMessage('Anda tidak memiliki wewenang untuk mengubah rekening.');
        } else {
          setErrorMessage(
            'Gagal memperbarui rekening bank. Silakan coba kembali beberapa saat lagi.'
          );
        }
        setIsSubmitting(false);
        return;
      }

      setSuccessMessage('Rekening bank berhasil diperbarui.');
      setEditingAccountId(null);
      setEditFormData(INITIAL_EDIT_FORM_STATE);
      setIsSubmitting(false);
      router.refresh();
    } catch {
      setErrorMessage('Terjadi kesalahan jaringan atau sistem. Silakan coba kembali.');
      setIsSubmitting(false);
    }
  };

  // Handler for Set-Default Action
  const handleSetDefault = async (targetAccountId: string) => {
    setSettingDefaultId(targetAccountId);
    setConfirmingArchiveId(null);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await setDefaultBankAccountAction(targetAccountId);

      if (!result.success) {
        const { code, message } = result.error;
        if (code === 'MFA_REQUIRED') {
          setErrorMessage('Verifikasi MFA diperlukan sebelum mengubah rekening utama.');
        } else if (code === 'NOT_FOUND') {
          setErrorMessage(message || 'Rekening bank tidak ditemukan.');
        } else if (code === 'BANK_DEFAULT_INVARIANT') {
          setErrorMessage(
            message || 'Hanya satu rekening aktif yang dapat dijadikan rekening utama.'
          );
        } else if (code === 'UNAUTHORIZED') {
          setErrorMessage('Anda tidak memiliki wewenang untuk mengubah rekening utama.');
        } else {
          setErrorMessage(
            'Gagal mengubah rekening utama. Silakan coba kembali beberapa saat lagi.'
          );
        }
        setSettingDefaultId(null);
        return;
      }

      setSuccessMessage('Rekening utama berhasil diperbarui.');
      setSettingDefaultId(null);
      router.refresh();
    } catch {
      setErrorMessage('Terjadi kesalahan jaringan atau sistem. Silakan coba kembali.');
      setSettingDefaultId(null);
    }
  };

  // Handler for Archive Action
  const handleConfirmArchive = async (targetAccountId: string) => {
    setArchivingAccountId(targetAccountId);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await archiveBankAccountAction(targetAccountId);

      if (!result.success) {
        const { code, message } = result.error;
        if (code === 'MFA_REQUIRED') {
          setErrorMessage('Verifikasi MFA diperlukan sebelum mengarsipkan rekening.');
        } else if (code === 'BANK_DEFAULT_INVARIANT') {
          setErrorMessage(
            'Rekening ini belum dapat diarsipkan karena aturan rekening utama. Tentukan rekening utama lain terlebih dahulu.'
          );
        } else if (code === 'NOT_FOUND') {
          setErrorMessage(message || 'Rekening bank tidak ditemukan.');
        } else if (code === 'UNAUTHORIZED') {
          setErrorMessage('Anda tidak memiliki wewenang untuk mengarsipkan rekening.');
        } else {
          setErrorMessage(
            'Gagal mengarsipkan rekening bank. Silakan coba kembali beberapa saat lagi.'
          );
        }
        setArchivingAccountId(null);
        setConfirmingArchiveId(null);
        return;
      }

      setSuccessMessage('Rekening bank berhasil diarsipkan.');
      setArchivingAccountId(null);
      setConfirmingArchiveId(null);
      router.refresh();
    } catch {
      setErrorMessage('Terjadi kesalahan jaringan atau sistem. Silakan coba kembali.');
      setArchivingAccountId(null);
      setConfirmingArchiveId(null);
    }
  };

  return (
    <div className="space-y-4" data-testid="bank-accounts-section">
      {/* Feedback Messages */}
      {successMessage && (
        <div
          role="status"
          data-testid="bank-account-success"
          className="rounded-md border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-600 dark:text-emerald-400"
        >
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          data-testid="bank-account-error"
          className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs font-medium text-destructive"
        >
          {errorMessage}
        </div>
      )}

      {/* Header bar with Tambah Rekening Button */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Daftar Rekening ({accounts?.length ?? 0})
        </span>
        {!isFormOpen && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setIsFormOpen(true);
              setEditingAccountId(null);
              setConfirmingArchiveId(null);
              setSuccessMessage(null);
              setErrorMessage(null);
            }}
            data-testid="open-add-bank-button"
            disabled={isAnyActionPending}
          >
            Tambah Rekening
          </Button>
        )}
      </div>

      {/* Add Bank Account Form */}
      {isFormOpen && (
        <form
          onSubmit={handleAddSubmit}
          className="rounded-lg border border-border bg-muted/20 p-4 space-y-4"
          data-testid="add-bank-account-form"
        >
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
              Form Rekening Baru
            </h3>
            <span className="text-[11px] text-muted-foreground">
              * Kolom wajib diisi
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* 1. Nama Bank */}
            <div className="space-y-1.5">
              <Label htmlFor="bank-name">
                Nama Bank <span className="text-destructive">*</span>
              </Label>
              <Input
                id="bank-name"
                name="bank_name"
                value={formData.bank_name}
                onChange={handleInputChange}
                placeholder="Contoh: Bank Central Asia (BCA)"
                required
                disabled={isSubmitting}
              />
            </div>

            {/* 2. Nomor Rekening */}
            <div className="space-y-1.5">
              <Label htmlFor="bank-account-number">
                Nomor Rekening <span className="text-destructive">*</span>
              </Label>
              <Input
                id="bank-account-number"
                name="account_number"
                value={formData.account_number}
                onChange={handleInputChange}
                placeholder="Contoh: 1234567890"
                required
                disabled={isSubmitting}
              />
            </div>

            {/* 3. Nama Pemilik Rekening */}
            <div className="space-y-1.5">
              <Label htmlFor="bank-holder-name">
                Nama Pemilik Rekening <span className="text-destructive">*</span>
              </Label>
              <Input
                id="bank-holder-name"
                name="account_holder_name"
                value={formData.account_holder_name}
                onChange={handleInputChange}
                placeholder="Contoh: PT Ruang Digital Solusindo"
                required
                disabled={isSubmitting}
              />
            </div>

            {/* 4. Kantor Cabang */}
            <div className="space-y-1.5">
              <Label htmlFor="bank-branch">Kantor Cabang</Label>
              <Input
                id="bank-branch"
                name="branch"
                value={formData.branch}
                onChange={handleInputChange}
                placeholder="Contoh: KCP Sudirman, Jakarta"
                disabled={isSubmitting}
              />
            </div>

            {/* 5. Rekening Utama (Checkbox boolean) */}
            <div className="space-y-1.5 sm:col-span-2 pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  id="bank-is-default"
                  type="checkbox"
                  checked={formData.is_default}
                  onChange={handleCheckboxChange}
                  disabled={isSubmitting}
                  className="h-4 w-4 rounded border-input bg-transparent text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  data-testid="bank-is-default-checkbox"
                />
                <span className="text-xs font-medium text-foreground">
                  Jadikan sebagai rekening utama (default penerimaan pembayaran)
                </span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCancelAdd}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              data-testid="submit-add-bank-button"
              className="min-w-36"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Rekening'}
            </Button>
          </div>
        </form>
      )}

      {/* Bank Accounts List */}
      {!accounts || accounts.length === 0 ? (
        <div
          data-testid="bank-accounts-empty"
          className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border/80 bg-muted/20 p-6 text-center"
        >
          <p className="text-sm font-medium text-foreground">Belum ada rekening bank.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Rekening bank operasional belum ditambahkan untuk penerimaan pembayaran klien.
          </p>
        </div>
      ) : (
        <div data-testid="bank-accounts-read" className="space-y-3">
          {accounts.map((account) => {
            const isEditingThisAccount = editingAccountId === account.id;
            const isConfirmingArchiveThisAccount = confirmingArchiveId === account.id;

            if (isEditingThisAccount) {
              return (
                <form
                  key={account.id}
                  onSubmit={(e) => handleEditSubmit(e, account.id)}
                  className="rounded-lg border border-primary/40 bg-card p-4 space-y-4 shadow-sm"
                  data-testid={`edit-bank-form-${account.id}`}
                >
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                      Edit Rekening: {account.bank_name}
                    </h4>
                    <span className="text-[11px] text-muted-foreground">
                      * Kolom wajib diisi
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* 1. Nama Bank */}
                    <div className="space-y-1.5">
                      <Label htmlFor={`edit-bank-name-${account.id}`}>
                        Nama Bank <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id={`edit-bank-name-${account.id}`}
                        name="bank_name"
                        value={editFormData.bank_name}
                        onChange={handleEditInputChange}
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    {/* 2. Nomor Rekening */}
                    <div className="space-y-1.5">
                      <Label htmlFor={`edit-account-number-${account.id}`}>
                        Nomor Rekening <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id={`edit-account-number-${account.id}`}
                        name="account_number"
                        value={editFormData.account_number}
                        onChange={handleEditInputChange}
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    {/* 3. Nama Pemilik Rekening */}
                    <div className="space-y-1.5">
                      <Label htmlFor={`edit-holder-name-${account.id}`}>
                        Nama Pemilik Rekening <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id={`edit-holder-name-${account.id}`}
                        name="account_holder_name"
                        value={editFormData.account_holder_name}
                        onChange={handleEditInputChange}
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    {/* 4. Kantor Cabang */}
                    <div className="space-y-1.5">
                      <Label htmlFor={`edit-branch-${account.id}`}>Kantor Cabang</Label>
                      <Input
                        id={`edit-branch-${account.id}`}
                        name="branch"
                        value={editFormData.branch}
                        onChange={handleEditInputChange}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleCancelEdit}
                      disabled={isSubmitting}
                    >
                      Batal
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isSubmitting}
                      data-testid={`submit-edit-bank-${account.id}`}
                      className="min-w-36"
                    >
                      {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </Button>
                  </div>
                </form>
              );
            }

            return (
              <div
                key={account.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-card p-4 transition-colors"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {account.bank_name}
                      </span>
                      {account.is_default && (
                        <Badge variant="default" className="text-[10px]">
                          Rekening Utama
                        </Badge>
                      )}
                      <Badge
                        variant={account.status === 'ACTIVE' ? 'secondary' : 'outline'}
                        className="text-[10px]"
                      >
                        {account.status === 'ACTIVE' ? 'Aktif' : 'Diarsipkan'}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        No. Rek: <strong className="font-mono text-foreground">{account.account_number}</strong>
                      </span>
                      <span>
                        a.n: <strong className="text-foreground">{account.account_holder_name}</strong>
                      </span>
                      {account.branch && <span>Cabang: {account.branch}</span>}
                    </div>
                  </div>

                  {/* Actions Area - ONLY for ACTIVE accounts */}
                  {account.status === 'ACTIVE' && (
                    <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                      {/* Action: Set as Default (Only for ACTIVE and is_default = false) */}
                      {!account.is_default && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSetDefault(account.id)}
                          disabled={isAnyActionPending}
                          data-testid={`set-default-bank-button-${account.id}`}
                        >
                          {settingDefaultId === account.id ? 'Memproses...' : 'Jadikan Rekening Utama'}
                        </Button>
                      )}

                      {/* Action: Edit (For all ACTIVE accounts) */}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleStartEdit(account)}
                        disabled={isAnyActionPending}
                        data-testid={`edit-bank-button-${account.id}`}
                      >
                        Edit
                      </Button>

                      {/* Action: Archive (For all ACTIVE accounts) */}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => {
                          setConfirmingArchiveId(account.id);
                          setEditingAccountId(null);
                          setIsFormOpen(false);
                          setErrorMessage(null);
                          setSuccessMessage(null);
                        }}
                        disabled={isAnyActionPending}
                        data-testid={`archive-bank-button-${account.id}`}
                      >
                        Arsipkan Rekening
                      </Button>
                    </div>
                  )}
                </div>

                {/* Inline Confirmation Prompt for Archive */}
                {isConfirmingArchiveThisAccount && (
                  <div
                    data-testid={`archive-confirmation-box-${account.id}`}
                    className="mt-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 space-y-3"
                  >
                    <p className="text-xs font-medium text-foreground">
                      Arsipkan rekening ini? Rekening yang diarsipkan tidak dapat digunakan sebagai rekening aktif.
                    </p>
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmingArchiveId(null)}
                        disabled={isAnyActionPending}
                        data-testid={`cancel-archive-bank-${account.id}`}
                      >
                        Batal
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => handleConfirmArchive(account.id)}
                        disabled={isAnyActionPending}
                        data-testid={`confirm-archive-bank-${account.id}`}
                      >
                        {archivingAccountId === account.id ? 'Mengarsipkan...' : 'Ya, Arsipkan'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
