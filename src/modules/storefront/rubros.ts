/**
 * Páginas por rubro (/rubros/<slug>/): la misma página, con la lista ya filtrada por ese rubro y
 * su propio título y descripción, para aparecer en búsquedas como «frutos secos Ciudadela».
 * La build escribe una página por rubro (scripts/prerender.mjs) y las suma al sitemap.
 *
 * Los nombres son los rubros del sistema (category_name de public_price_list) al 04/12/2026.
 * Si en el sistema se agrega o renombra un rubro, se cambia acá. Sin APIs del navegador: lo usa
 * también la build (scripts/seo.ts).
 */
export type Rubro = { slug: string; name: string };

export const RUBROS: readonly Rubro[] = [
  { slug: "frutos-secos", name: "Frutos secos" },
  { slug: "semillas", name: "Semillas" },
  { slug: "legumbres-y-cereales", name: "Legumbres y cereales" },
  { slug: "harinas", name: "Harinas" },
  { slug: "aceites", name: "Aceites" },
  { slug: "infusiones", name: "Infusiones" },
  { slug: "endulzantes", name: "Endulzantes" },
  { slug: "barras-y-snacks", name: "Barras y snacks" },
  { slug: "chocolates-y-golosinas", name: "Chocolates y golosinas" },
  { slug: "untables", name: "Untables" },
  { slug: "bebidas", name: "Bebidas" },
  { slug: "refrigerados", name: "Refrigerados" }
];

export function rubroPath(rubro: Rubro): string {
  return `/rubros/${rubro.slug}/`;
}

/** El rubro de una dirección como /rubros/harinas/ (con o sin barra final). */
export function rubroFromPath(pathname: string): Rubro | undefined {
  const match = /^\/rubros\/([a-z0-9-]+)\/?$/.exec(pathname);
  return match ? RUBROS.find((r) => r.slug === match[1]) : undefined;
}

export function rubroTitle(rubro: Rubro): string {
  return `${rubro.name} en Ciudadela · Precios de hoy · Alverde dietética`;
}

export function rubroDescription(rubro: Rubro): string {
  return `${rubro.name} en la dietética Alverde, Estero Bellaco 433, Ciudadela. Mirá precios y stock de hoy, al día desde la caja del local, y consultá por WhatsApp.`;
}
