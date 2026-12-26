/** Rules for testimonials, shared by the website form and the control app. The database repeats the limits. */
export const TESTIMONIAL_LIMITS = { name: 60, role: 80, quoteMin: 10, quoteMax: 320 } as const;

export const CHARACTERS = { pria: 'Laki-laki', wanita: 'Perempuan', hijab: 'Berhijab', peci: 'Berpeci', kacamata: 'Berkacamata', topi: 'Bertopi' } as const;
export type CharacterId = keyof typeof CHARACTERS;
export const isCharacter = (value: unknown): value is CharacterId => typeof value === 'string' && Object.hasOwn(CHARACTERS, value);

/** The page adds the quotation marks itself. Marks around the whole text go; marks around a few words inside it stay. */
export function plainQuote(input: string): string {
  let text = input.replace(/\s+/g, ' ').trim();
  for (;;) {
    const inner = /^(?:["“”„«»].*["“”„«»]|['‘’].*['‘’])$/.test(text) ? text.slice(1, -1).trim()
      : /^["“„«].*["”»][.!?]$/.test(text) ? (text.slice(1, -2) + text.slice(-1)).trim()
      : (text.match(/["“”„«»]/g)?.length === 1) ? text.replace(/^["“”„«»]\s*|\s*["“”„«»]$/g, '') : text;
    if (inner === text) return text;
    text = inner;
  }
}

export interface TestimonialInput { name: string; role: string; quote: string; avatar: CharacterId }

export function readTestimonial(input: { name?: unknown; role?: unknown; quote?: unknown; avatar?: unknown }): { value: TestimonialInput; problem: string | null } {
  const line = (value: unknown) => (typeof value === 'string' ? value : '').replace(/\s+/g, ' ').trim();
  const value: TestimonialInput = { name: line(input.name), role: line(input.role), quote: plainQuote(line(input.quote)), avatar: isCharacter(input.avatar) ? input.avatar : 'pria' };
  const { name, role, quoteMin, quoteMax } = TESTIMONIAL_LIMITS;
  const problem = value.name.length < 2 || value.name.length > name ? `Tulis nama 2 sampai ${name} huruf.`
    : value.role.length > role ? `Usaha atau pekerjaan paling banyak ${role} huruf.`
    : value.quote.length < quoteMin ? 'Ceritanya terlalu pendek. Tulis satu kalimat atau lebih.'
    : value.quote.length > quoteMax ? `Ceritanya terlalu panjang. Paling banyak ${quoteMax} huruf.` : null;
  return { value, problem };
}
