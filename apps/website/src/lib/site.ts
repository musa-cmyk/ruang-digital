export const SITE = {
  name: 'Ruang Digital',
  tagline: 'Ruang untuk ide tanpa batas',
  /** The only personal detail the OWNER allows on the site. No profession, address or phone number. */
  owner: 'Musa Abdullah',
  url: (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL ? 'https://ruangdigital-id.vercel.app' : 'http://localhost:3000')).replace(/\/$/, ''),
  whatsapp: '6283804370092',
  instagram: 'https://www.instagram.com/ruangdigital_ai',
  lynk: 'https://lynk.id/musa_abdl',
  tiktok: 'https://www.tiktok.com/@ruangdigital_ai',
} as const;

/** The public half of the robot check (Cloudflare Turnstile). The secret half is TURNSTILE_SECRET_KEY on the server. */
export const ROBOT_KEY = process.env.NEXT_PUBLIC_TURNSTILE_KEY || '0x4AAAAAAHNqFPCv2B2djW-I';

export function whatsappLink(message = 'Halo Ruang Digital, saya mau tanya soal pembuatan website/aplikasi.'): string {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;
}
