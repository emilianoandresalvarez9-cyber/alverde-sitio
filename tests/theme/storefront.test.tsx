import { describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import type { PriceListState } from "../../src/modules/storefront/usePriceList";
import { groupProducts } from "../../src/modules/storefront/priceList";
import { HERO_PHOTO, HERO_PHOTO_MEDIUM, HERO_PHOTO_SMALL, HERO_SRCSET } from "../../src/modules/storefront/PhotoHero";
import { FEATURED_PRODUCTS, NEW_PRODUCTS, SHOWCASE_PRODUCTS } from "../../src/modules/storefront/shopInfo";
import { RUBROS, type Rubro } from "../../src/modules/storefront/rubros";

/**
 * Sitio público: identidad propia (lima, logo escrito a mano y foto de portada) sin romper las reglas del sistema.
 * La hoja tiene una paleta --sitio-* para los dos temas y fuera de ella no fija colores.
 */
const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), "utf8");
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const definedVars = (css: string) => new Set([...stripComments(css).matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)].map((m) => m[1]));
const usedVars = (css: string) => new Set([...stripComments(css).matchAll(/var\(\s*(--[a-zA-Z0-9-]+)/g)].map((m) => m[1]));

describe("src/styles/storefront.css", () => {
  const sheet = stripComments(read("src/styles/storefront.css"));

  it("los colores sueltos viven sólo en la paleta --sitio-*", () => {
    const withoutPalette = sheet.replace(/--sitio-[a-z-]+\s*:[^;]+;/g, "");
    const literal = withoutPalette.match(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|color-mix)\(|\b(?:white|black|red|green|blue|gray|grey)\b(?!-)/g);
    expect(literal, `colores fuera de la paleta: ${literal?.join(", ")}`).toBeNull();
  });

  it("la marca usa la lima #e1ff82 y el tema oscuro redefine el panel", () => {
    expect(sheet).toMatch(/--sitio-lima:\s*#e1ff82/);
    expect(sheet).toMatch(/\[data-theme="midnight-bio"\] \.sitio\s*\{[^}]*--sitio-panel:/);
  });

  it("cada variable que usa está definida en la hoja, en tokens.css o en los dos temas", () => {
    const botanical = definedVars(read("src/styles/themes/alverde-botanical.css"));
    const midnight = definedVars(read("src/styles/themes/midnight-bio.css"));
    const tokens = definedVars(read("src/styles/tokens.css"));
    const local = definedVars(sheet);
    // --logo-semilla es opcional: el logo cae en el lima si nadie la define.
    const optional = new Set(["--logo-semilla"]);
    const missing = [...usedVars(sheet)].filter((v) => !local.has(v) && !optional.has(v) && !tokens.has(v) && !(botanical.has(v) && midnight.has(v)));
    expect(missing, `variables sin definir: ${missing.join(", ")}`).toEqual([]);
  });

  it("con «reducir movimiento» no queda ninguna animación", () => {
    const reduced = sheet.slice(sheet.indexOf("prefers-reduced-motion"));
    expect(reduced).toMatch(/\.sitio \*, \.sitio \*::after \{ animation:\s*none\s*!important/);
  });

  it("la portada pone la foto de fondo y en celular la baja como franja debajo del texto", () => {
    expect(sheet).toMatch(/\.portada__foto \{[^}]*object-fit: cover;/);
    expect(sheet).toMatch(/@media \(max-width: 820px\) \{[\s\S]*\.portada__foto \{[^}]*position: relative;[^}]*order: 2;/);
  });

  it("los títulos usan Fraunces, servida desde el propio sitio", () => {
    expect(sheet).toMatch(/@font-face \{[^}]*font-family: "Fraunces";[^}]*url\("\.\.\/assets\/fonts\/fraunces-latin-full-normal\.woff2"\)/);
    expect(existsSync(join(root, "src/assets/fonts/fraunces-latin-full-normal.woff2"))).toBe(true);
    expect(existsSync(join(root, "src/assets/fonts/LICENSE-Fraunces.txt"))).toBe(true);
    expect(sheet).toMatch(/\.portada__titulo \{[^}]*var\(--sitio-titulos\)/);
  });
});

const state = vi.hoisted(() => ({ current: null as unknown }));
vi.mock("../../src/modules/storefront/usePriceList", () => ({ usePriceList: () => state.current }));
vi.mock("../../src/shared/theme/ThemeToggle", () => ({ ThemeToggle: () => null }));
const { ProductSheet } = await import("../../src/modules/storefront/ProductSheet");
const { PublicPricesPage } = await import("../../src/pages/PublicPricesPage");

const base: PriceListState = {
  products: [], branches: [], branchId: null, setBranchId: () => undefined,
  isLoading: false, failed: false, updatedAt: 1_000, now: 1_000, changed: new Set()
};
const rows = [
  { presentation_id: "c1", product_id: "f1", product_name: "Almendras", brand_name: "Del local", category_name: "Frutos secos", presentation_name: "Bolsa 250 g", sold_by_weight: false, price: 4000, availability: "disponible" },
  { presentation_id: "c2", product_id: "f1", product_name: "Almendras", brand_name: "Del local", category_name: "Frutos secos", presentation_name: "Granel", sold_by_weight: true, price: 14.8, availability: "ultimas" },
  { presentation_id: "c3", product_id: "f2", product_name: "Yerba", brand_name: null, category_name: null, presentation_name: "Paquete 500 g", sold_by_weight: false, price: 3200.5, availability: "sin_stock" }
];
const render = (patch: Partial<PriceListState>, rubro?: Rubro) => {
  state.current = { ...base, ...patch };
  return renderToStaticMarkup(<PublicPricesPage rubro={rubro} />);
};

describe("Sitio público: entrar a un producto", () => {
  const product = (description: string | null) => groupProducts([{ ...rows[0]!, description }])[0]!;
  const sheet = (description: string | null) =>
    renderToStaticMarkup(<ProductSheet product={product(description)} open changed={new Set()} onClose={() => undefined} />);

  it("sólo se abre el producto que tiene descripción; vacía o en blanco, queda como texto", () => {
    const opener = /<button type="button" class="renglon__abrir" aria-haspopup="dialog"><span class="renglon__nombre">([^<]+)</g;
    const opened = (description: string | null) =>
      [...render({ products: groupProducts(rows.map((r) => r.product_id === "f1" ? { ...r, description } : r)) }).matchAll(opener)].map((m) => m[1]);
    expect(opened("Para granolas y postres.")).toEqual(["Almendras"]);
    for (const empty of [null, "", "  \n "]) expect(opened(empty)).toEqual([]);
  });

  it("muestra el precio de hoy y, abajo, la descripción", () => {
    const html = sheet("Para granolas y postres.");
    expect(html).toContain("Del local · Frutos secos");
    expect(html).toContain('<p class="producto__descripcion">Para granolas y postres.</p>');
    expect(html.indexOf("$4.000")).toBeLessThan(html.indexOf("producto__descripcion"));
  });

  it("sin descripción no deja el lugar vacío, y el texto nunca se interpreta como HTML", () => {
    expect(sheet(null)).not.toContain("producto__descripcion");
    expect(sheet("<img src=x>")).toContain("&lt;img src=x&gt;");
  });
});

const siteCss = stripComments(read("src/styles/storefront.css"));

describe("Sitio público: página", () => {
  it("muestra el logo, la portada con su foto y el acceso del personal", () => {
    const html = render({ products: groupProducts(rows) });
    expect(html.match(/<svg class="logo sitio__logo"/g)).toHaveLength(2);
    expect(html.match(/<path class="logo__semilla"/g)).toHaveLength(2);
    expect(html).toMatch(/<a class="sitio__marca" href="\/" aria-label="Alverde, dietética natural"><svg class="logo sitio__logo"[^>]*aria-hidden="true"/);
    expect(html).toMatch(/<section class="portada portada--foto" aria-labelledby="sitio-titulo"><img class="portada__foto" src="\/portada\/portada-granos\.webp" alt=""/);
    const title = html.match(/<h1 class="portada__titulo"[^>]*>(.*?)<\/h1>/)?.[1] ?? "";
    expect(title.replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, "")).toBe("Comer rico y sano, todos los días.");
    expect(html).toContain('<a href="https://alverdesystem.pages.dev/">Ingreso del personal</a>');
  });

  it("la lista va por rubro; cada presentación con su precio y sólo se avisa lo que no es normal", () => {
    const html = render({ products: groupProducts(rows) });
    expect([...html.matchAll(/<h3 class="precios__titulo">([^<]+)<\/h3>/g)].map((m) => m[1])).toEqual(["Frutos secos", "Otros productos"]);
    expect(html).toMatch(/<span class="renglon__nombre">Almendras<\/span><span class="renglon__marca">Del local<\/span>/);
    expect(html).toMatch(/<li class="renglon__linea renglon__linea--disponible"><span class="renglon__que">Bolsa 250 g<\/span><span class="renglon__puntos" aria-hidden="true"><\/span><span class="precio">\$4\.000<\/span><\/li>/);
    expect(html).toMatch(/renglon__linea--ultimas"><span class="renglon__que">Granel<span class="renglon__aviso">Queda poco<\/span><\/span>.*?<span class="precio">\$14\.800\/kg<\/span>/);
    expect(html).toMatch(/renglon__linea--sin_stock"><span class="renglon__que">Paquete 500 g<span class="renglon__aviso">Sin stock<\/span><\/span>.*?<span class="precio">\$3\.200,50<\/span>/);
    expect(html).not.toContain(">Disponible<");
    expect(html).toContain("<span>2 productos</span>");
  });

  it("resalta el precio que cambió en la última actualización, y sólo ese", () => {
    const html = render({ products: groupProducts(rows), changed: new Set(["c1"]) });
    expect(html.match(/sitio__precio--cambio/g)).toHaveLength(1);
    expect(html).toMatch(/<span class="precio sitio__precio--cambio">\$4\.000<\/span>/);
  });

  it("dice hace cuánto se actualizó y avisa si no pudo actualizar, sin borrar la lista", () => {
    expect(render({ products: groupProducts(rows), updatedAt: 1_000, now: 1_000 + 5 * 60_000 })).toContain("Actualizado</p>");
    const stale = render({ products: groupProducts(rows), failed: true });
    expect(stale).toContain("No pudimos actualizar la lista");
    expect(stale).toContain("Almendras");
    expect(stale).toContain('class="sitio__vivo sitio__vivo--sin"');
  });

  it("sin lista y sin conexión explica qué pasó; con la base vacía, qué va a aparecer", () => {
    expect(render({ failed: true, updatedAt: null })).toContain("No pudimos traer la lista de precios");
    expect(render({})).toContain("Todavía no hay productos publicados");
  });

  it("con más de una sucursal deja elegir, y lista las que tienen dirección", () => {
    const html = render({
      products: groupProducts(rows),
      branches: [{ id: "b1", name: "Centro", address: "San Martín 100" }, { id: "b2", name: "Norte", address: null }]
    });
    expect(html).toMatch(/<select[^>]*><option value="b1" selected="">Centro<\/option><option value="b2">Norte<\/option><\/select>/);
    expect(html).toMatch(/<h3 class="contacto__rotulo">Dónde estamos<\/h3>/);
    expect(html).not.toContain("sucursal Centro");
    expect(html).toMatch(/<li><strong>Centro<\/strong><span>San Martín 100<\/span><a class="contacto__llegar" href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&amp;query=San%20Mart%C3%ADn%20100%2C%20Buenos%20Aires%2C%20Argentina" target="_blank" rel="noopener noreferrer">Cómo llegar<\/a><\/li>/);
    expect(html).not.toMatch(/<strong>Norte<\/strong>/);
    expect(render({ products: groupProducts(rows), branches: [{ id: "b1", name: "Centro", address: null }] })).not.toContain("<select");
  });

  it("sin sucursales de la base (y en el HTML de la build) muestra la Casa central con «Cómo llegar»", () => {
    const html = render({ branches: [] });
    expect(html).toMatch(/<li><strong>Casa central<\/strong><span>Estero Bellaco 433 \(Ciudadela\)<\/span><a class="contacto__llegar" href="[^"]*query=Estero%20Bellaco%20433%2C%20Ciudadela%2C%20Buenos%20Aires%2C%20Argentina"/);
  });

  it("cada producto de la lista y de Destacados tiene «Pedir por WhatsApp» con el mensaje escrito", () => {
    const html = render({ products: groupProducts(rows) });
    expect(html).toContain('<a class="renglon__pedir" href="https://wa.me/5491168032383?text=Hola%2C%20Alverde.%20Quer%C3%ADa%20pedir%20Almendras%20(Del%20local).%20%C2%BFLo%20tienen%20para%20pasar%20a%20buscar%3F"');
    expect(html).toContain("Quer%C3%ADa%20pedir%20Yerba.%20");
    expect(html.match(/class="vitrina__pedir"/g)).toHaveLength(FEATURED_PRODUCTS.length);
  });

  it("el pie enlaza una página por rubro", () => {
    const html = render({});
    const links = [...html.matchAll(/<nav class="sitio__pie-rubros" aria-label="Rubros">(.*?)<\/nav>/g)][0]?.[1] ?? "";
    expect([...links.matchAll(/href="([^"]+)"/g)].map((m) => m[1])).toEqual(RUBROS.map((r) => `/rubros/${r.slug}/`));
  });

  it("en una página de rubro la lista arranca filtrada y el título lo nombra", () => {
    const frutos = RUBROS.find((r) => r.slug === "frutos-secos")!;
    const html = render({ products: groupProducts(rows) }, frutos);
    expect(html).toContain('<h2 class="sitio__subtitulo" id="precios-titulo">Frutos secos: precios de hoy</h2>');
    expect(html).toContain("Almendras");
    expect(html).not.toContain('<span class="renglon__nombre">Yerba</span>');
    expect(html).toMatch(/<a href="\/rubros\/frutos-secos\/" aria-current="page">Frutos secos<\/a>/);
  });

  it("muestra horarios, teléfono y WhatsApp del local", () => {
    const html = render({ products: groupProducts(rows) });
    expect(html).toMatch(/<dt>Lunes a sábado<\/dt><dd>9 a 21 h<\/dd>/);
    expect(html).toMatch(/<dt>Domingos y feriados<\/dt><dd>9 a 14 h<\/dd>/);
    expect(html).toContain('href="tel:+5491168032383"');
    expect(html).toContain("+54 9 11 6803-2383");
    expect(html.match(/href="https:\/\/wa\.me\/5491168032383\?text=Hola%2C%20Alverde\.%20Quer%C3%ADa%20hacer%20una%20consulta\." target="_blank" rel="noopener noreferrer"/g)).toHaveLength(3);
    // Arriba de todo, antes de la portada: horario y teléfono a la vista.
    expect(html.indexOf('class="sitio__aviso"')).toBeLessThan(html.indexOf('class="portada'));
    expect(html).toMatch(/<div class="sitio__ancho sitio__aviso-fila"><p><span>Lunes a sábado, 9 a 21 h<\/span><span>Domingos y feriados, 9 a 14 h<\/span><\/p><a href="tel:\+5491168032383">/);
    expect(html).toMatch(/<nav class="sitio__nav" aria-label="Secciones"><a href="#productos">Destacados<\/a><a href="#novedades">Novedades<\/a><a href="#precios">Lista de precios<\/a><a href="#contacto">Horarios y contacto<\/a><\/nav>/);
  });

  it("mientras carga muestra el esqueleto de la lista y del precio de cada vitrina", () => {
    const html = render({ isLoading: true, updatedAt: null });
    expect(html).toContain("Cargando precios…");
    expect(html).toContain('<div class="precios precios--espera" aria-hidden="true">');
    expect(html.match(/<span class="esqueleto vitrina__precio-espera"><\/span>/g)).toHaveLength(FEATURED_PRODUCTS.length);
    expect(html.match(/<span class="esqueleto gondola__espera" aria-hidden="true"><\/span>/g)).toHaveLength(NEW_PRODUCTS.length);
    const showcases = html.slice(html.indexOf('<div class="vitrina"'), html.indexOf('id="precios"'));
    expect(showcases).not.toContain("Buscar en la lista de precios");
  });

  it("sin conexión deja el esqueleto debajo del aviso, porque sigue reintentando", () => {
    const html = render({ failed: true, updatedAt: null });
    expect(html).toContain("No pudimos traer la lista de precios");
    expect(html).toContain('<div class="precios precios--espera" aria-hidden="true">');
  });

  it("los enlaces a una sección bajan deslizando, salvo con «reducir movimiento»", () => {
    expect(siteCss).toMatch(/html:has\(\.sitio\) \{ scroll-behavior: smooth; \}/);
    expect(siteCss).toMatch(/prefers-reduced-motion: reduce\) \{\s*html:has\(\.sitio\) \{ scroll-behavior: auto; \}/);
  });

  it("hay dos vitrinas: Destacados de a un producto y Novedades como góndola, cada producto con su foto y su texto", () => {
    const html = render({});
    expect(html).toContain('<div class="vitrina" role="group" aria-roledescription="carrusel" aria-label="Productos destacados">');
    expect(html).toContain('<ul class="gondola">');
    expect(html.indexOf('aria-label="Productos destacados"')).toBeLessThan(html.indexOf('<ul class="gondola">'));
    expect(html.indexOf('<ul class="gondola">')).toBeLessThan(html.indexOf('id="precios"'));
    for (const product of SHOWCASE_PRODUCTS) {
      expect(html).toContain(`src="/productos/${product.slug}.webp" alt="${product.name} ${product.brand}"`);
    }
    for (const product of FEATURED_PRODUCTS) {
      expect(html).toContain(`<p class="vitrina__marca">${product.brand}</p><h3 class="vitrina__nombre">${product.name}</h3><p class="vitrina__bio">${product.story}</p>`);
    }
    for (const product of NEW_PRODUCTS) {
      expect(html).toContain(`<span class="gondola__marca">${product.brand}</span><span class="gondola__nombre">${product.name}</span><span class="gondola__bio">${product.story}</span>`);
    }
  });

  it("sin el producto en la lista la vitrina no inventa precio y ofrece buscarlo", () => {
    const html = render({});
    const showcases = html.slice(html.indexOf('<div class="vitrina"'), html.indexOf('id="precios"'));
    expect(showcases).not.toMatch(/\$\s?\d/);
    expect(showcases).not.toContain("vitrina__oferta");
    expect(showcases.match(/Buscar en la lista de precios/g)).toHaveLength(FEATURED_PRODUCTS.length);
    expect(showcases.match(/Consultá en el local/g)).toHaveLength(NEW_PRODUCTS.length);
  });

  it("con el producto en la lista la vitrina muestra su precio y su stock de hoy", () => {
    const tofu = { presentation_id: "t1", product_id: "pt", product_name: "Tofu firme", brand_name: "Tofu Manía", category_name: "Refrigerados", presentation_name: "Paquete 300 g", sold_by_weight: false, price: 5200, availability: "ultimas" };
    const html = render({ products: groupProducts([tofu]) });
    expect(html).toContain('<p class="vitrina__oferta"><span class="precio vitrina__precio">$5.200</span><span class="vitrina__presentacion">Paquete 300 g</span><span class="vitrina__aviso">Últimas unidades</span></p>');
    expect(html.match(/vitrina__oferta/g)).toHaveLength(1);
    expect(html).toContain("Ver en la lista de precios");
  });

  it("cada vitrina arranca en su primer producto y sólo ese queda a la vista de un lector de pantalla", () => {
    const html = render({});
    expect(html.match(/class="vitrina__ficha vitrina__ficha--activa" aria-hidden="false"/g)).toHaveLength(1);
    expect(html.match(/class="vitrina__ficha vitrina__ficha--oculta" aria-hidden="true"/g)).toHaveLength(FEATURED_PRODUCTS.length - 1);
    expect(html).toContain(`Producto 1 de ${FEATURED_PRODUCTS.length}: ${FEATURED_PRODUCTS[0]!.name}`);
  });

  it("se puede cambiar de producto con flechas y con una miniatura por producto", () => {
    const html = render({});
    expect(html.match(/aria-label="Producto anterior"/g)).toHaveLength(1);
    expect(html.match(/aria-label="Producto siguiente"/g)).toHaveLength(1);
    expect(html.match(/class="vitrina__miniatura"/g)).toHaveLength(FEATURED_PRODUCTS.length);
    expect(html.match(/class="vitrina__miniatura" aria-label="[^"]+" aria-current="true"/g)).toHaveLength(1);
  });

  it("la foto de la portada está en public/portada", () => {
    expect(existsSync(join(root, `public${HERO_PHOTO}`))).toBe(true);
    expect(existsSync(join(root, `public${HERO_PHOTO_SMALL}`))).toBe(true);
    expect(existsSync(join(root, `public${HERO_PHOTO_MEDIUM}`))).toBe(true);
  });

  it("index.html pide la foto de la portada antes que el JavaScript, con el mismo srcset", () => {
    const html = read("index.html");
    expect(html).toContain(`imagesrcset="${HERO_SRCSET}"`);
    expect(html).toMatch(/<link rel="preload" as="image"[^>]*imagesizes="100vw"/);
    expect(render({})).toContain(`srcSet="${HERO_SRCSET}"`);
  });

  it("al compartir el sitio por WhatsApp o redes se ve la foto, el nombre y una frase", () => {
    const html = read("index.html");
    for (const tag of ["og:title", "og:description", "og:image", "og:url", "twitter:card"]) expect(html, tag).toContain(tag);
    expect(html).toContain('content="%SITIO_URL%/portada/compartir.jpg"');
    expect(existsSync(join(root, "public/portada/compartir.jpg"))).toBe(true);
    // robots.txt y sitemap.xml los arma la build (scripts/seo.ts, probado en seo.test.ts).
    expect(existsSync(join(root, "public/robots.txt"))).toBe(false);
  });

  it("la build escribe la página en el HTML y el navegador la toma sin rehacerla", () => {
    expect(JSON.parse(read("package.json")).scripts.build).toMatch(/vite build --ssr src\/entry-server\.tsx .*&& node scripts\/prerender\.mjs$/);
    expect(read("src/shared/components/mountPage.tsx")).toContain("hydrateRoot(container, node)");
    expect(JSON.parse(read("package.json")).dependencies).not.toHaveProperty("@supabase/supabase-js");
  });

  it("el primer Tab salta a la lista y los filtros quedan a mano al recorrerla", () => {
    const html = render({});
    expect(html).toMatch(/<div class="sitio"><a class="sitio__saltar" href="#precios">/);
    const sheet = stripComments(read("src/styles/storefront.css"));
    expect(sheet).toMatch(/\.lista-filtros \{ position: sticky;/);
    expect(sheet).toMatch(/@media \(max-width: 820px\) \{[\s\S]*\.rubros \{ position: sticky;[^}]*overflow-x: auto;/);
  });

  it("las fotos de las vitrinas están cargadas", () => {
    for (const product of SHOWCASE_PRODUCTS) {
      expect(existsSync(join(root, `public/productos/${product.slug}.webp`)), product.slug).toBe(true);
    }
  });
});
