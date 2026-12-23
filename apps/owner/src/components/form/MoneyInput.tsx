'use client';

import { useLayoutEffect, useRef, useState, type InputHTMLAttributes } from 'react';

/** "1500000.5" to "1.500.000,5" */
export function groupThousands(value: string): string {
  const [whole = '', cents] = value.split('.');
  return whole.replace(/\B(?=(\d{3})+$)/g, '.') + (cents === undefined ? '' : `,${cents}`);
}
/** What the owner typed or pasted, back to a plain number string with at most two decimals. */
export function parseMoney(text: string): string {
  const [whole = '', cents] = text.replace(/[^\d,]/g, '').split(',');
  return whole.replace(/^0+(?=\d)/, '') + (cents === undefined ? '' : `.${cents.slice(0, 2)}`);
}

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'type'> { value?: string; defaultValue?: string | number; onChange?: (value: string) => void }

/** Rupiah field with thousand separators. In plain forms `name` submits the number without separators. */
export function MoneyInput({ value, defaultValue = '', onChange, name, ...rest }: Props) {
  const [own, setOwn] = useState(String(defaultValue));
  const current = value ?? own;
  const input = useRef<HTMLInputElement>(null);
  /** Characters right of the cursor that are not separators, so typing in the middle keeps its place. */
  const tail = useRef<number | null>(null);
  useLayoutEffect(() => {
    const field = input.current;
    if (!field || tail.current === null) return;
    let position = field.value.length;
    for (let left = tail.current; position > 0 && left > 0; position--) if (field.value[position - 1] !== '.') left--;
    field.setSelectionRange(position, position);
    tail.current = null;
  });
  return (
    <>
      <input {...rest} ref={input} type="text" inputMode="decimal" autoComplete="off" value={groupThousands(current)} onChange={(event) => {
        const { value: text, selectionStart } = event.target;
        tail.current = text.slice(selectionStart ?? text.length).replace(/\./g, '').length;
        const next = parseMoney(text);
        setOwn(next);
        onChange?.(next);
      }} />
      {name && <input type="hidden" name={name} value={current} />}
    </>
  );
}
