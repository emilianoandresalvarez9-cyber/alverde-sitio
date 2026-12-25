import { describe, expect, it } from "vitest";
import { productForShowcase, showcasePhotoUrl, toShowcases, withFallback, type ShowcaseRow } from "./showcase";
import { FEATURED_PRODUCTS } from "./shopInfo";
import type { PublicProduct } from "./priceList";

const URL = "https://abcd.supabase.co";
const row = (over: Partial<ShowcaseRow>): ShowcaseRow => ({
  section: "destacados", position: 0, product_id: "p1", product_name: "Tofu", brand_name: "Tofu Manía",
  story: "Para saltear.", photo_path: "p1/1.webp", ...over
});

describe("toShowcases", () => {
  it("separa por vitrina, en orden, con la foto del Storage", () => {
    const result = toShowcases([
      row({ product_id: "p2", product_name: "Leche", section: "novedades", photo_path: "p2/9.webp" }),
      row({ product_id: "p3", product_name: "Barra", position: 1 }),
      row({})
    ], URL);
    expect(result.destacados.map((p) => p.productId)).toEqual(["p1", "p3"]);
    expect(result.novedades[0]).toMatchObject({ name: "Leche", photoUrl: `${URL}/storage/v1/object/public/vitrina/p2/9.webp` });
  });

  it("descarta filas sin foto, con rutas raras o de otra vitrina", () => {
    const result = toShowcases([
      row({ photo_path: null }), row({ product_id: "x", photo_path: "../secreto" }),
      row({ product_id: "y", photo_path: "/abs.webp" }), row({ product_id: "z", section: "ofertas" })
    ], URL);
    expect(result).toEqual({ destacados: [], novedades: [] });
  });

  it("sin marca ni texto quedan vacíos, no «null»", () => {
    const [item] = toShowcases([row({ brand_name: null, story: null })], URL).destacados;
    expect(item).toMatchObject({ brand: "", story: "" });
  });
});

describe("withFallback", () => {
  it("usa las de siempre mientras Administración no arme la vitrina", () => {
    expect(withFallback(undefined, FEATURED_PRODUCTS)).toBe(FEATURED_PRODUCTS);
    expect(withFallback([], FEATURED_PRODUCTS)).toBe(FEATURED_PRODUCTS);
    const own = toShowcases([row({})], URL).destacados;
    expect(withFallback(own, FEATURED_PRODUCTS)).toBe(own);
  });
});

describe("productForShowcase y la URL", () => {
  const list = [{ id: "p1", name: "Tofu firme", brand: "Tofu Manía", category: null, photoPath: null, description: null, presentations: [] }] as PublicProduct[];
  it("busca por id cuando la ficha viene de la base, y por palabras si no", () => {
    expect(productForShowcase(list, toShowcases([row({})], URL).destacados[0]!)?.name).toBe("Tofu firme");
    expect(productForShowcase(list, toShowcases([row({ product_id: "otro" })], URL).destacados[0]!)).toBeNull();
    expect(productForShowcase(list, { slug: "t", name: "Tofu", brand: "", story: "", find: "tofu firme" })?.id).toBe("p1");
  });

  it("arma la URL pública sin barras dobles", () => {
    expect(showcasePhotoUrl(`${URL}/`, "a b/1.webp")).toBe(`${URL}/storage/v1/object/public/vitrina/a%20b/1.webp`);
  });
});
