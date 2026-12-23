'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { ConfirmModal, type ConfirmModalProps } from './ConfirmModal';

type Question = Pick<ConfirmModalProps, 'title' | 'description' | 'confirmLabel' | 'variant'>;

/** `ask` opens the app's own confirmation and resolves to the answer. Render `dialog` once. */
export function useConfirm(): { ask: (question: Question) => Promise<boolean>; dialog: ReactNode } {
  const [open, setOpen] = useState<{ question: Question; answer: (yes: boolean) => void } | null>(null);
  const ask = useCallback((question: Question) => new Promise<boolean>((resolve) => setOpen({ question, answer: (yes) => { setOpen(null); resolve(yes); } })), []);
  return { ask, dialog: open && <ConfirmModal isOpen {...open.question} onConfirm={() => open.answer(true)} onCancel={() => open.answer(false)} /> };
}
