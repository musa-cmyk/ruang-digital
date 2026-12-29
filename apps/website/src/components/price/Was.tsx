import { rupiah, type Price } from '@ruang-digital/business';

const promoEnd = (date: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(date));

/** The usual price, struck through, while a promo runs. */
export const Was = ({ price }: { price: Price }) => (price.was === null ? null : <s className="was"><span className="sr-only">Harga biasa </span>{rupiah(price.was)}</s>);
/** One line for the whole page: until when the promo of these prices runs. */
export function PromoNote({ prices }: { prices: Price[] }) {
  const running = prices.filter((price) => price.was !== null);
  if (running.length === 0) return null;
  const ends = running.map((price) => price.until);
  const end = ends[0];
  return <p className="promo-note">{end && ends.every((until) => until === end) ? `Promo sampai ${promoEnd(end)}` : 'Sedang promo'}</p>;
}
