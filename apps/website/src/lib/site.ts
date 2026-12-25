export const SITE = {
  name: 'Ruang Digital',
  tagline: 'Ruang untuk ide tanpa batas',
  /** The only personal detail the OWNER allows on the site. No profession, address or phone number. */
  owner: 'Musa Abdullah',
  url: (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')).replace(/\/$/, ''),
  whatsapp: '6283804370092',
  instagram: 'https://www.instagram.com/ruangdigital_ai',
  lynk: 'https://lynk.id/musa_abdl',
  tiktok: 'https://www.tiktok.com/@ruangdigital_ai',
} as const;

export function whatsappLink(message = 'Halo Ruang Digital, saya mau tanya soal pembuatan website/aplikasi.'): string {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;
}
