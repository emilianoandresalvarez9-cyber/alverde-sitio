import "./styles/global.css";
import "./styles/storefront.css";
import "./styles/rediseno.css";
import { PublicPricesPage } from "./pages/PublicPricesPage";
import { mountPage } from "./shared/components/mountPage";
import { rubroFromPath } from "./modules/storefront/rubros";

// Página pública: sin sesión y sin service worker propio (no guarda datos del local en el equipo
// del visitante).
// En /rubros/<slug>/ la lista arranca filtrada por ese rubro (mismo dato que usó el prerender).
mountPage(<PublicPricesPage rubro={rubroFromPath(window.location.pathname)} />);
