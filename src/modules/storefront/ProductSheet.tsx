import { Modal } from "../../shared/ui";
import { env } from "../../shared/config/env";
import { availabilityNote, priceText, productPhotoUrl, type PublicProduct } from "./priceList";
import { productOrderMessage, whatsappHref } from "./shopInfo";

/** Las presentaciones de un producto, cada una con su aviso de stock y el precio a la derecha. */
export function PresentationList({ product, changed }: { product: PublicProduct; changed: ReadonlySet<string> }) {
  return (
    <ul className="renglon__presentaciones">
      {product.presentations.map((presentation) => {
        const note = availabilityNote(presentation);
        return (
          <li key={presentation.id} className={`renglon__linea renglon__linea--${presentation.availability}`}>
            <span className="renglon__que">
              {presentation.name}
              {note && <span className="renglon__aviso">{note}</span>}
            </span>
            <span className="renglon__puntos" aria-hidden="true" />
            <span className={changed.has(presentation.id) ? "precio sitio__precio--cambio" : "precio"}>{priceText(presentation)}</span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * El producto por dentro: foto, precios de hoy y, abajo, la descripción que escribió
 * Administración (para qué se usa, características). Sin descripción, esa parte no aparece.
 */
export function ProductSheet({ product, open, changed, onClose }: {
  product: PublicProduct;
  open: boolean;
  changed: ReadonlySet<string>;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={product.name} subtitle={[product.brand, product.category].filter(Boolean).join(" · ") || undefined}
      footer={(
        <a className="contacto__whatsapp" href={whatsappHref(productOrderMessage(product.name, product.brand))} target="_blank" rel="noopener noreferrer">
          Pedir por WhatsApp
        </a>
      )}>
      {product.photoPath && (
        <img className="producto__foto" src={productPhotoUrl(env.supabaseUrl, product.photoPath)} alt="" decoding="async" />
      )}
      <PresentationList product={product} changed={changed} />
      {product.description && <p className="producto__descripcion">{product.description}</p>}
    </Modal>
  );
}
