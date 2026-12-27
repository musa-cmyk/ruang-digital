import { promoEnd, rupiah, type Product } from '@/lib/store';

/** The normal price is struck through only while a promo really runs. */
export function Price({ product }: { product: Pick<Product, 'price' | 'promo_price' | 'promo_until'> }) {
  if (product.promo_price === null) return <p className="price"><strong>{rupiah(product.price)}</strong></p>;
  return (
    <div className="price-promo">
      <p className="price"><strong>{rupiah(product.promo_price)}</strong></p>
      <p className="price-was"><span className="sr-only">Harga biasa </span><s>{rupiah(product.price)}</s>{product.promo_until && <span>sampai {promoEnd(product.promo_until)}</span>}</p>
    </div>
  );
}
