import type { CSSProperties } from "react";
import { Icon } from "../../shared/ui";
import { filterProducts, liveOffer, EMPTY_PRICE_FILTERS, type PublicProduct } from "./priceList";

/**
 * Productos parados en el estante de la portada, con su foto real recortada (public/portada/).
 * `alto` es el alto en el estante como fracción del más alto, para que un tofu no mida lo mismo
 * que un cartón de leche; `apoyo` inclina las barritas como si estuvieran apoyadas.
 */
export type ShelfItem = { file: string; alto: number; apoyo: number };

export const SHELF_ITEMS: readonly ShelfItem[] = [
  { file: "jugo-estancia-los-naranjos", alto: 0.92, apoyo: 0 },
  { file: "franui", alto: 0.72, apoyo: 0 },
  { file: "barra-integra-arandanos", alto: 0.78, apoyo: -14 },
  { file: "leche-de-almendras-pampa-vida", alto: 1, apoyo: 0 },
  { file: "tofu-tofu-mania", alto: 0.5, apoyo: 0 },
  { file: "barra-integra-mani-chocolate", alto: 0.78, apoyo: 12 }
];

/** Cuántos resultados se muestran en la portada antes de mandar a la lista. */
export const HERO_RESULTS = 4;

type Props = {
  title: string;
  products: readonly PublicProduct[];
  categories: readonly string[];
  isLoading: boolean;
  search: string;
  onSearch: (value: string) => void;
  onPickCategory: (category: string) => void;
  status: string;
  live: boolean;
  whatsapp: string;
};

/**
 * Portada: el frente de la etiqueta. El eslogan arriba, el buscador de verdad (escribe en el de
 * la lista y muestra el precio de hoy ahí mismo) y los productos del local parados en el estante,
 * apoyados sobre el borde de la etiqueta. El sello dice que los precios son de hoy.
 */
export function Portada({ title, products, categories, isLoading, search, onSearch, onPickCategory, status, live, whatsapp }: Props) {
  const query = search.trim();
  const matches = query ? filterProducts(products, { ...EMPTY_PRICE_FILTERS, search: query }) : [];
  const shown = matches.slice(0, HERO_RESULTS);

  return (
    <section className="portada" aria-labelledby="sitio-titulo">
      <div className="portada__etiqueta">
        <p className={live ? "portada__sello" : "portada__sello portada__sello--sin"} role="status">
          <span className="portada__sello-titulo">Precios de hoy</span>
          <span className="portada__sello-hora">{status}</span>
        </p>

        <h1 className="portada__titulo" id="sitio-titulo">
          {title.split(/(?<=,) /).map((line, index) => (
            <span key={index} className="portada__linea">{index > 0 ? " " : ""}{line}</span>
          ))}
        </h1>
        <p className="portada__bajada">
          Mirá qué hay hoy en el local y a cuánto está. La lista sale de nuestra caja, así que
          siempre está al día.
        </p>

        <form className="portada__busqueda" role="search" onSubmit={(event) => {
          event.preventDefault();
          document.getElementById("precios")?.scrollIntoView({ block: "start" });
        }}>
          <label className="portada__rotulo" htmlFor="portada-busqueda">¿Qué estás buscando?</label>
          <div className="portada__campo">
            <Icon name="search" />
            <input id="portada-busqueda" type="search" autoComplete="off" placeholder="Almendras, yerba, tofu…"
              value={search} onChange={(event) => onSearch(event.target.value)} />
            <button type="submit">Ver precios</button>
          </div>
        </form>

        {query && !isLoading && (
          <div className="portada__resultados" aria-live="polite">
            {shown.length > 0 ? (
              <>
                <ul className="portada__lista">
                  {shown.map((product) => {
                    const offer = liveOffer(product);
                    return (
                      <li key={product.id} className="portada__resultado">
                        <span className="portada__producto">
                          <strong>{product.name}</strong>
                          <span>{[product.brand, offer?.presentation].filter(Boolean).join(" · ")}</span>
                        </span>
                        {offer && <span className="precio portada__precio">{offer.price}</span>}
                        {offer?.note && <span className="portada__aviso">{offer.note}</span>}
                      </li>
                    );
                  })}
                </ul>
                <a className="portada__mas" href="#precios">
                  {matches.length > shown.length ? `Ver los ${matches.length} en la lista de precios` : "Ver en la lista de precios"}
                </a>
              </>
            ) : (
              <p className="portada__nada">
                No encontramos «{query}» en la lista de hoy.{" "}
                <a href={whatsapp} target="_blank" rel="noopener noreferrer">Preguntanos por WhatsApp</a>.
              </p>
            )}
          </div>
        )}

        {!query && categories.length > 1 && (
          <ul className="portada__rubros" aria-label="Rubros de la lista">
            {categories.slice(0, 6).map((category) => (
              <li key={category}>
                <a href="#precios" onClick={() => onPickCategory(category)}>{category}</a>
              </li>
            ))}
          </ul>
        )}

        <div className="estante" aria-hidden="true">
          {SHELF_ITEMS.map((item, index) => (
            <span key={item.file} className="estante__producto"
              style={{ "--alto": item.alto, "--apoyo": `${item.apoyo}deg`, "--orden": index } as CSSProperties}>
              <img src={`/portada/${item.file}.webp`} alt="" decoding="async" draggable={false} />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
