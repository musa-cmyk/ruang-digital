'use client';

import { useEffect, useState } from 'react';

export function PayButton({ token, amount }: { token: string; amount: string }) {
  const [opening, setOpening] = useState(false);
  // Coming back with the browser's Back button restores the old page state.
  useEffect(() => {
    const reset = () => setOpening(false);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);
  return (
    <form action="/api/bayar" method="post" onSubmit={() => setTimeout(() => setOpening(true))}>
      <input type="hidden" name="token" value={token} />
      <button type="submit" className="button water button-lime pay-button" disabled={opening}>{opening ? 'Membuka halaman bayar…' : `Bayar ${amount}`}</button>
    </form>
  );
}
