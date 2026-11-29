import type { FeaturedProduct } from "./shopInfo";
import { findProduct, type PublicProduct } from "./priceList";

export type ShowcaseRow = {
  section: string;
  position: number;
  product_id: string;
  product_name: string;
  brand_name: string | null;
  story: string | null;
  photo_path: string | null;
};

export type Showcases = { destacados: FeaturedProduct[]; novedades: FeaturedProduct[] };

/** Las rutas que guarda Administración: carpeta del producto y archivo, sin «..» ni barras al inicio. */
const SAFE_PATH = /^[a-z0-9][a-z0-9/_.-]{0,199}$/;

/** URL pública de una foto del bucket «vitrina». */
export function showcasePhotoUrl(supabaseUrl: string, path: string): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/vitrina/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/**
 * Las vitrinas que armó Administración, en orden. Se descartan las filas sin foto o con una
 * ruta rara. Una vitrina vacía queda vacía: quien llama decide qué mostrar en su lugar.
 */
export function toShowcases(rows: readonly ShowcaseRow[], supabaseUrl: string): Showcases {
  const result: Showcases = { destacados: [], novedades: [] };
  const sorted = [...rows].sort((a, b) => a.position - b.position || a.product_name.localeCompare(b.product_name, "es"));
  for (const row of sorted) {
    if (row.section !== "destacados" && row.section !== "novedades") continue;
    if (!row.photo_path || row.photo_path.includes("..") || !SAFE_PATH.test(row.photo_path)) continue;
    result[row.section].push({
      slug: row.product_id,
      productId: row.product_id,
      name: row.product_name,
      brand: row.brand_name ?? "",
      story: row.story ?? "",
      find: row.product_name,
      photoUrl: showcasePhotoUrl(supabaseUrl, row.photo_path)
    });
  }
  return result;
}

/** Lo de Administración si armó esa vitrina; si no (o si la consulta falló), las de siempre. */
export function withFallback(loaded: FeaturedProduct[] | undefined, fixed: readonly FeaturedProduct[]): readonly FeaturedProduct[] {
  return loaded && loaded.length > 0 ? loaded : fixed;
}

/** El producto de la lista que corresponde a una ficha de vitrina: por id si lo tiene, si no por palabras. */
export function productForShowcase(products: readonly PublicProduct[], item: FeaturedProduct): PublicProduct | null {
  if (item.productId) return products.find((product) => product.id === item.productId) ?? null;
  return findProduct(products, item.find);
}
