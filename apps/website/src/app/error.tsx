'use client';

import { useEffect } from 'react';

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Public website error:', error);
  }, [error]);

  return (
    <div role="alert">
      <h2>Terjadi kendala saat memuat halaman</h2>
      <p>{error.message || 'Mohon coba beberapa saat lagi.'}</p>
      <button type="button" onClick={() => reset()}>
        Muat Ulang
      </button>
    </div>
  );
}
