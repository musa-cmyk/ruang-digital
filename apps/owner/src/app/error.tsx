'use client';

import { useEffect } from 'react';

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Basic client-side error notification placeholder
    console.error('Owner application error:', error);
  }, [error]);

  return (
    <div role="alert">
      <h2>Terjadi kesalahan pada aplikasi</h2>
      <p>{error.message || 'Kesalahan tidak terduga terjadi.'}</p>
      <button type="button" onClick={() => reset()}>
        Coba lagi
      </button>
    </div>
  );
}
