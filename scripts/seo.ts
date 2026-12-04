/**
 * Lo que leen Google y los buscadores (y no ve el visitante): la ficha del local en datos
 * estructurados (schema.org, JSON-LD), robots.txt y sitemap.xml. Lo usa vite.config.ts (seo).
 *
 * Los datos del local repiten los de src/modules/storefront/shopInfo.ts (horario y teléfono) y la
 * dirección de la Casa central que publica el sistema (public_branches). Ese archivo no se puede
 * importar acá porque lee import.meta.env, que en la build no existe: shopInfo.test.ts compara
 * los dos para que no se desfasen. Tienen que coincidir con la ficha de Google Business Profile.
 */
import { RUBROS, rubroPath } from "../src/modules/storefront/rubros";

export const SHOP = {
  name: "Alverde",
  description:
    "Dietética natural de barrio en Ciudadela: frutos secos, semillas, legumbres y cereales, harinas, aceites, infusiones, endulzantes, barras, bebidas y refrigerados. Lista de precios y stock al día.",
  /** Mismo número que PHONE_DISPLAY, en formato internacional. */
  telephone: "+5491168032383",
  address: {
    streetAddress: "Estero Bellaco 433",
    addressLocality: "Ciudadela",
    addressRegion: "Buenos Aires",
    postalCode: "1702",
    addressCountry: "AR"
  },
  /** Mismo horario que OPENING_HOURS (lunes a sábado 9 a 21 h; domingos 9 a 14 h). */
  hours: [
    { dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:00", closes: "21:00" },
    { dayOfWeek: ["Sunday"], opens: "09:00", closes: "14:00" }
  ],
  priceRange: "$$"
} as const;

/** Rubros de la lista de precios, para «qué vende» el local. */
const CATEGORIES = RUBROS.map((r) => r.name);

/** Ficha del local en schema.org: Google la usa para entender qué es, dónde está y cuándo abre. */
export function localBusiness(siteUrl: string): Record<string, unknown> {
  const url = `${siteUrl}/`;
  const query = encodeURIComponent(`${SHOP.address.streetAddress}, ${SHOP.address.addressLocality}, ${SHOP.address.addressRegion}`);
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${url}#local`,
    name: SHOP.name,
    alternateName: "alverde dietética",
    description: SHOP.description,
    url,
    image: `${siteUrl}/portada/compartir.jpg`,
    logo: `${siteUrl}/favicon.svg`,
    telephone: SHOP.telephone,
    priceRange: SHOP.priceRange,
    currenciesAccepted: "ARS",
    address: { "@type": "PostalAddress", ...SHOP.address },
    hasMap: `https://www.google.com/maps/search/?api=1&query=${query}`,
    areaServed: ["Ciudadela", "Tres de Febrero"],
    openingHoursSpecification: SHOP.hours.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.dayOfWeek, opens: h.opens, closes: h.closes })),
    contactPoint: { "@type": "ContactPoint", telephone: SHOP.telephone, contactType: "customer service", availableLanguage: "es" },
    knowsAbout: CATEGORIES,
    potentialAction: {
      "@type": "CommunicateAction",
      target: `https://wa.me/${SHOP.telephone.replace(/\D/g, "")}`,
      name: "Escribir por WhatsApp"
    }
  };
}

/** El JSON-LD listo para el <head>. Escapa «<» para que ningún texto pueda cerrar el <script>. */
export function jsonLdScript(data: unknown): string {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

export function robotsTxt(siteUrl: string): string {
  return ["User-agent: *", "Allow: /", "", `Sitemap: ${siteUrl}/sitemap.xml`, ""].join("\n");
}

/** La portada y una página por rubro. La fecha es la de la build (cada publicación cambia la lista). */
export function sitemapXml(siteUrl: string, lastmod: Date): string {
  const day = lastmod.toISOString().slice(0, 10);
  const paths = ["/", ...RUBROS.map(rubroPath)];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map((path) => `  <url><loc>${siteUrl}${path}</loc><lastmod>${day}</lastmod><changefreq>daily</changefreq></url>`),
    "</urlset>",
    ""
  ].join("\n");
}
