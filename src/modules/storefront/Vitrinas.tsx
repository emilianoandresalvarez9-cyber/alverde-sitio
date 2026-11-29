import { featuredPhotoSrc, type FeaturedProduct } from "./shopInfo";
import type { LiveOffer } from "./priceList";

type VitrinaProps = {
  label: string;
  products: readonly FeaturedProduct[];
  offerFor: (product: FeaturedProduct) => LiveOffer | null;
  offersLoading: boolean;
  onSeeInList: (product: FeaturedProduct) => void;
};

/** El precio de hoy en su cartel, el esqueleto mientras llega, o nada si el local no lo tiene. */
function Cartel({ offer, loading, className }: { offer: LiveOffer | null; loading: boolean; className: string }) {
  if (!offer && loading) return <p className={className} aria-hidden="true"><span className="esqueleto cartel__espera" /></p>;
  if (!offer) return null;
  return (
    <p className={className}>
      <span className="precio cartel__precio">{offer.price}</span>
      <span className="cartel__presentacion">{offer.presentation}</span>
      {offer.note && <span className="cartel__aviso">{offer.note}</span>}
    </p>
  );
}

function SeeInList({ product, offer, loading, onSeeInList }: { product: FeaturedProduct; offer: LiveOffer | null; loading: boolean; onSeeInList: VitrinaProps["onSeeInList"] }) {
  return (
    <a className="vitrina__enlace" href="#precios" onClick={() => onSeeInList(product)}>
      {offer || loading ? "Ver en la lista de precios" : "Buscar en la lista de precios"}
    </a>
  );
}

/**
 * Destacados: los productos parados en un estante, cada uno con el cartel colgado del borde con
 * su precio de hoy. Si Administración carga más de los que entran, el estante sigue en otra fila.
 */
export function Estante({ label, products, offerFor, offersLoading, onSeeInList }: VitrinaProps) {
  return (
    <ul className="destacados" aria-label={label}>
      {products.map((product) => {
        const offer = offerFor(product);
        return (
          <li key={product.slug} className="destacado">
            <div className="destacado__foto">
              <img src={featuredPhotoSrc(product)} alt={`${product.name} ${product.brand}`} loading="lazy" draggable={false} />
            </div>
            <Cartel offer={offer} loading={offersLoading} className="cartel" />
            <p className="vitrina__marca">{product.brand}</p>
            <h3 className="vitrina__nombre">{product.name}</h3>
            <p className="vitrina__bio">{product.story}</p>
            <SeeInList product={product} offer={offer} loading={offersLoading} onSeeInList={onSeeInList} />
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Novedades: lo que entró, renglón por renglón, como el remito de la última entrega: la foto
 * chica, qué es y el precio a la derecha. Otra forma que Destacados a propósito.
 */
export function Remito({ label, products, offerFor, offersLoading, onSeeInList }: VitrinaProps) {
  return (
    <ol className="remito" aria-label={label}>
      {products.map((product) => {
        const offer = offerFor(product);
        return (
          <li key={product.slug} className="remito__renglon">
            <div className="remito__foto">
              <img src={featuredPhotoSrc(product)} alt={`${product.name} ${product.brand}`} loading="lazy" draggable={false} />
            </div>
            <div className="remito__texto">
              <p className="vitrina__marca">{product.brand}</p>
              <h3 className="vitrina__nombre">{product.name}</h3>
              <p className="vitrina__bio">{product.story}</p>
              <SeeInList product={product} offer={offer} loading={offersLoading} onSeeInList={onSeeInList} />
            </div>
            <Cartel offer={offer} loading={offersLoading} className="remito__precio" />
          </li>
        );
      })}
    </ol>
  );
}
