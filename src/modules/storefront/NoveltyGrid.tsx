import { Icon } from "../../shared/ui";
import { featuredPhotoSrc, type FeaturedProduct } from "./shopInfo";
import type { LiveOffer } from "./priceList";

/**
 * Novedades como góndola: los productos uno al lado del otro, cada uno en su ficha. Es una
 * composición distinta de Destacados (un producto por vez), así las dos secciones no se repiten.
 */
export function NoveltyGrid({ products, offerFor, offersLoading, onSeeInList }: {
  products: readonly FeaturedProduct[];
  offerFor: (product: FeaturedProduct) => LiveOffer | null;
  offersLoading: boolean;
  onSeeInList: (product: FeaturedProduct) => void;
}) {
  return (
    <ul className="gondola">
      {products.map((product) => {
        const offer = offerFor(product);
        return (
          <li key={product.slug} className="gondola__item">
            <a className="gondola__ficha" href="#precios" onClick={() => onSeeInList(product)}>
              <span className="gondola__foto-caja">
                <img className="gondola__foto" src={featuredPhotoSrc(product)} alt={`${product.name} ${product.brand}`} loading="lazy" draggable={false} />
              </span>
              <span className="gondola__texto">
                <span className="gondola__marca">{product.brand}</span>
                <span className="gondola__nombre">{product.name}</span>
                <span className="gondola__bio">{product.story}</span>
                <span className="gondola__pie">
                  {offer ? (
                    <>
                      <span className="precio gondola__precio">{offer.price}</span>
                      <span className="gondola__presentacion">{offer.presentation}</span>
                      {offer.note && <span className="gondola__aviso">{offer.note}</span>}
                    </>
                  ) : offersLoading ? <span className="esqueleto gondola__espera" aria-hidden="true" /> : <span className="gondola__presentacion">Consultá en el local</span>}
                  <span className="gondola__flecha" aria-hidden="true"><Icon name="chevron_right" /></span>
                </span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
