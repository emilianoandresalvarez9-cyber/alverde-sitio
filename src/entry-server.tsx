import { renderToString } from "react-dom/server";
import { PublicPricesPage } from "./pages/PublicPricesPage";
import { RUBROS, rubroDescription, rubroPath, rubroTitle, type Rubro } from "./modules/storefront/rubros";

export { RUBROS, rubroDescription, rubroPath, rubroTitle };

/**
 * La página como queda antes de que lleguen los datos (portada, vitrinas y la lista en espera),
 * escrita en el HTML en la build (scripts/prerender.mjs). El celular ve la portada apenas llega
 * el HTML, sin esperar a que baje y corra el JavaScript; después React la toma (hydrateRoot).
 */
export function render(rubro?: Rubro): string {
  return renderToString(<PublicPricesPage rubro={rubro} />);
}
