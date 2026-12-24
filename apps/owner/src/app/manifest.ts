import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kontrol Ruang Digital', short_name: 'Kontrol RD', description: 'Permintaan, penawaran, pekerjaan, dan tagihan Ruang Digital.',
    lang: 'id', start_url: '/dashboard', scope: '/', display: 'standalone', background_color: '#0B1220', theme_color: '#0B1220',
    icons: [
      { src: '/ikon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/ikon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/ikon-penuh-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
