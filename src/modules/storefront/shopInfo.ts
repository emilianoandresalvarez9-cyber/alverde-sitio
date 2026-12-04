// Datos del local que muestra el sitio público. Los pasó el dueño el 28/11/2026; para cambiarlos
// se edita este archivo. No vienen de la base.

export type OpeningHours = { days: string; hours: string };

/** Horario de atención. Los feriados van con el horario de domingo. */
export const OPENING_HOURS: readonly OpeningHours[] = [
  { days: "Lunes a sábado", hours: "9 a 21 h" },
  { days: "Domingos y feriados", hours: "9 a 14 h" }
];

/** Celular del local, como se lee. */
export const PHONE_DISPLAY = "+54 9 11 6803-2383";

/** Sólo los dígitos, con código de país: es el formato de `tel:` y de wa.me. */
export function phoneDigits(display: string): string {
  return display.replace(/\D/g, "");
}

export function telHref(display: string = PHONE_DISPLAY): string {
  return `tel:+${phoneDigits(display)}`;
}

/** Enlace para abrir WhatsApp con un mensaje ya escrito. */
export function whatsappHref(message: string, display: string = PHONE_DISPLAY): string {
  return `https://wa.me/${phoneDigits(display)}?text=${encodeURIComponent(message)}`;
}

/**
 * Dónde entra el personal: el sistema de caja y stock, que vive en otro sitio. Se puede cambiar
 * con la variable VITE_SISTEMA_URL sin tocar el código.
 */
export const STAFF_URL: string = (import.meta.env.VITE_SISTEMA_URL as string | undefined)?.trim() || "https://alverdesystem.pages.dev/";

export const WHATSAPP_GREETING = "Hola, Alverde. Quería hacer una consulta.";

/** Mensaje de «Pedir por WhatsApp» de un producto: el cliente lo pasa a buscar al local. */
export function productOrderMessage(name: string, brand?: string | null): string {
  return `Hola, Alverde. Quería pedir ${name}${brand ? ` (${brand})` : ""}. ¿Lo tienen para pasar a buscar?`;
}

/**
 * Dirección de la Casa central, como la publica el sistema (public_branches). Se muestra mientras
 * llega la de la base y queda escrita en el HTML para los buscadores.
 */
export const MAIN_BRANCH = { id: "casa-central", name: "Casa central", address: "Estero Bellaco 433 (Ciudadela)" } as const;

/** «Cómo llegar»: abre Google Maps (o la app) con la dirección. «Calle 123 (Barrio)» → «Calle 123, Barrio». */
export function mapsHref(address: string): string {
  const place = `${address.replace(/\s*\(([^)]*)\)/, ", $1")}, Buenos Aires, Argentina`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
}

export type FeaturedProduct = {
  /** Nombre del archivo de foto en /productos/<slug>.webp (ver public/productos/LEEME.txt). */
  slug: string;
  name: string;
  brand: string;
  /** Qué es y cómo se usa, en una o dos frases. Sin precio: el precio sale de la lista. */
  story: string;
  /** Palabras para encontrarlo en la lista de precios y mostrar su precio y stock de hoy. */
  find: string;
  /** Producto de la base, cuando la vitrina la eligió Administración: el precio se busca por id. */
  productId?: string;
  /** Foto subida desde Administración (Storage). Sin esto, la foto fija de /productos. */
  photoUrl?: string;
};

/** Vitrina «Destacados»: lo que más sale del local. */
export const FEATURED_PRODUCTS: readonly FeaturedProduct[] = [
  { slug: "franui", name: "Frambuesas con chocolate", brand: "Franuí", story: "Frambuesas enteras bañadas en chocolate. Se guardan en el freezer y se comen bien frías.", find: "franui" },
  { slug: "jugo-estancia-los-naranjos", name: "Jugo de naranja", brand: "Estancia Los Naranjos", story: "Jugo de naranja exprimido. Va en la heladera y se toma así, sin agregarle nada.", find: "jugo naranja" },
  { slug: "tofu-tofu-mania", name: "Tofu", brand: "Tofu Manía", story: "Tofu para la cocina de todos los días: salteado, al horno o cortado en una ensalada.", find: "tofu firme" }
];

/** Vitrina «Novedades»: lo último que entró. */
export const NEW_PRODUCTS: readonly FeaturedProduct[] = [
  { slug: "leche-de-almendras-pampa-vida", name: "Leche de almendras", brand: "Pampa Vida", story: "Bebida de almendras sin azúcar. Para el café, el licuado o la granola de la mañana.", find: "leche almendras sin azucar" },
  { slug: "barra-integra-mani-chocolate", name: "Barra de maní y chocolate", brand: "Íntegra", story: "Barra proteica de maní y chocolate. Entra en la mochila y resuelve la media tarde.", find: "barra integra mani chocolate" },
  { slug: "barra-integra-arandanos", name: "Barra de maní y arándanos", brand: "Íntegra", story: "Barra proteica de pasta de maní con arándanos, para después de entrenar o entre comidas.", find: "barra integra arandanos" }
];

/** Todos los productos con foto en una vitrina. */
export const SHOWCASE_PRODUCTS: readonly FeaturedProduct[] = [...FEATURED_PRODUCTS, ...NEW_PRODUCTS];

export function featuredPhotoSrc(product: Pick<FeaturedProduct, "slug" | "photoUrl">): string {
  return product.photoUrl ?? `/productos/${product.slug}.webp`;
}
