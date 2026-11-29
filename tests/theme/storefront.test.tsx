import { describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import type { PriceListState } from "../../src/modules/storefront/usePriceList";
import { groupProducts } from "../../src/modules/storefront/priceList";
import { Portada, SHELF_ITEMS } from "../../src/modules/storefront/Portada";
import { FEATURED_PRODUCTS, NEW_PRODUCTS, SHOWCASE_PRODUCTS } from "../../src/modules/storefront/shopInfo";

/**
 * Sitio público: identidad propia (etiqueta de almacén natural) sin romper las reglas del sistema.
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

  it("la paleta es la de la etiqueta y el tema oscuro la redefine", () => {
    expect(sheet).toMatch(/--sitio-avena:\s*#ece3cc/);
    expect(sheet).toMatch(/--sitio-mostaza:\s*#ecb63c/);
    expect(sheet).toMatch(/\[data-theme="midnight-bio"\] \.sitio\s*\{[^}]*--sitio-avena:/);
  });

  it("los campos y avisos del sistema toman la paleta del sitio", () => {
    expect(sheet).toMatch(/\.sitio \{[^}]*--color-fondo: var\(--sitio-avena\);[^}]*--fuente: var\(--sitio-texto\);/);
  });

  it("cada variable que usa está definida en la hoja, en tokens.css o en los dos temas", () => {
    const botanical = definedVars(read("src/styles/themes/alverde-botanical.css"));
    const midnight = definedVars(read("src/styles/themes/midnight-bio.css"));
    const tokens = definedVars(read("src/styles/tokens.css"));
    const local = definedVars(sheet);
    // Las del estante (alto, apoyo y orden de cada foto) las pone Portada en línea.
    const inline = new Set([...read("src/modules/storefront/Portada.tsx").matchAll(/"(--[a-z-]+)"[:,]/g)].map((m) => m[1]));
    const missing = [...usedVars(sheet)].filter((v) => !local.has(v) && !inline.has(v) && !tokens.has(v) && !(botanical.has(v) && midnight.has(v)));
    expect(missing, `variables sin definir: ${missing.join(", ")}`).toEqual([]);
  });

  it("con «reducir movimiento» no queda ninguna animación", () => {
    const reduced = sheet.slice(sheet.indexOf("prefers-reduced-motion"));
    expect(reduced).toMatch(/\.sitio \*, \.sitio \*::after \{ animation:\s*none\s*!important/);
  });

  it("los productos se asientan en el estante una sola vez y sin animación ya están en su lugar", () => {
    expect(sheet).toMatch(/\.estante__producto img \{[^}]*animation: sitio-asienta [^;]* backwards;/);
    expect(sheet).not.toMatch(/sitio-asienta[^;}]*infinite/);
  });

  it("títulos y textos usan Anybody y Archivo, servidas desde el propio sitio", () => {
    for (const [family, file, license] of [["Anybody", "anybody-latin-wdth-normal.woff2", "LICENSE-Anybody.txt"], ["Archivo", "archivo-latin-wdth-normal.woff2", "LICENSE-Archivo.txt"]] as const) {
      expect(sheet).toMatch(new RegExp(`@font-face \\{[^}]*font-family: "${family}";[^}]*url\\("\\.\\./assets/fonts/${file}"\\)`));
      expect(existsSync(join(root, `src/assets/fonts/${file}`))).toBe(true);
      expect(existsSync(join(root, `src/assets/fonts/${license}`))).toBe(true);
    }
    expect(sheet).toMatch(/\.portada__titulo \{[^}]*var\(--sitio-titulos\)/);
  });
});

const state = vi.hoisted(() => ({ current: null as unknown }));
vi.mock("../../src/modules/storefront/usePriceList", () => ({ usePriceList: () => state.current }));
vi.mock("../../src/shared/theme/ThemeToggle", () => ({ ThemeToggle: () => null }));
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
const render = (patch: Partial<PriceListState>) => {
  state.current = { ...base, ...patch };
  return renderToStaticMarkup(<PublicPricesPage />);
};

const siteCss = stripComments(read("src/styles/storefront.css"));

describe("Sitio público: página", () => {
  it("muestra la marca, la portada con su buscador y el acceso del personal", () => {
    const html = render({ products: groupProducts(rows) });
    expect(html.match(/<span class="marca__nombre">alverde<\/span><span class="marca__bajada">dietética natural<\/span>/g)).toHaveLength(2);
    expect(html).toMatch(/<section class="portada" aria-labelledby="sitio-titulo">/);
    expect(html).toMatch(/<h1 class="portada__titulo" id="sitio-titulo"><span class="portada__linea">Comer rico y sano,<\/span><span class="portada__linea"> todos los días\.<\/span><\/h1>/);
    expect(html).toContain('<input id="portada-busqueda" type="search"');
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
    expect(html).toContain("2 productos. Lo que no dice nada al lado está disponible.");
  });

  it("resalta el precio que cambió en la última actualización, y sólo ese", () => {
    const html = render({ products: groupProducts(rows), changed: new Set(["c1"]) });
    expect(html.match(/sitio__precio--cambio/g)).toHaveLength(1);
    expect(html).toMatch(/<span class="precio sitio__precio--cambio">\$4\.000<\/span>/);
  });

  it("dice hace cuánto se actualizó y avisa si no pudo actualizar, sin borrar la lista", () => {
    expect(render({ products: groupProducts(rows), updatedAt: 1_000, now: 1_000 + 5 * 60_000 })).toContain("Actualizado hace 5 minutos");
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
    expect(html).toContain("Actualizado recién, sucursal Centro");
    expect(html).toMatch(/<li><strong>Centro<\/strong><span>San Martín 100<\/span><\/li>/);
    expect(html).not.toMatch(/<strong>Norte<\/strong>/);
    expect(render({ products: groupProducts(rows), branches: [{ id: "b1", name: "Centro", address: null }] })).not.toContain("<select");
  });

  it("muestra horarios, teléfono y WhatsApp del local", () => {
    const html = render({ products: groupProducts(rows) });
    expect(html).toMatch(/<dt>Lunes a sábado<\/dt><dd>9 a 21 h<\/dd>/);
    expect(html).toMatch(/<dt>Domingos y feriados<\/dt><dd>9 a 14 h<\/dd>/);
    expect(html).toContain('href="tel:+5491168032383"');
    expect(html).toContain("+54 9 11 6803-2383");
    expect(html.match(/href="https:\/\/wa\.me\/5491168032383\?text=[^"]+" target="_blank" rel="noopener noreferrer"/g)).toHaveLength(1);
    // Arriba de todo, antes de la portada: horario y teléfono a la vista.
    expect(html.indexOf('class="sitio__aviso"')).toBeLessThan(html.indexOf('class="portada"'));
    expect(html).toMatch(/<div class="sitio__ancho sitio__aviso-fila"><p><span>Lunes a sábado, 9 a 21 h<\/span><span>Domingos y feriados, 9 a 14 h<\/span><\/p><a href="tel:\+5491168032383">/);
    expect(html).toMatch(/<nav class="sitio__nav" aria-label="Secciones"><a href="#productos">Destacados<\/a><a href="#novedades">Novedades<\/a><a href="#precios">Lista de precios<\/a><a href="#contacto">Horarios y contacto<\/a><\/nav>/);
  });

  it("mientras carga muestra el esqueleto de la lista y del precio de cada vitrina", () => {
    const html = render({ isLoading: true, updatedAt: null });
    expect(html).toContain("Cargando precios…");
    expect(html).toContain('<div class="precios precios--espera" aria-hidden="true">');
    expect(html.match(/<span class="esqueleto cartel__espera"><\/span>/g)).toHaveLength(SHOWCASE_PRODUCTS.length);
    const showcases = html.slice(html.indexOf('<ul class="destacados"'), html.indexOf('id="precios"'));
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

  it("hay dos vitrinas con formas distintas: Destacados en estante y Novedades como remito", () => {
    const html = render({});
    expect(html).toContain('<ul class="destacados" aria-label="Productos destacados">');
    expect(html).toContain('<ol class="remito" aria-label="Novedades">');
    expect(html.indexOf('aria-label="Productos destacados"')).toBeLessThan(html.indexOf('aria-label="Novedades"'));
    expect(html.indexOf('aria-label="Novedades"')).toBeLessThan(html.indexOf('id="precios"'));
    for (const product of SHOWCASE_PRODUCTS) {
      expect(html).toContain(`src="/productos/${product.slug}.webp" alt="${product.name} ${product.brand}"`);
      expect(html).toContain(`<p class="vitrina__marca">${product.brand}</p><h3 class="vitrina__nombre">${product.name}</h3><p class="vitrina__bio">${product.story}</p>`);
    }
    expect(html.match(/class="destacado"/g)).toHaveLength(FEATURED_PRODUCTS.length);
    expect(html.match(/class="remito__renglon"/g)).toHaveLength(NEW_PRODUCTS.length);
  });

  it("sin el producto en la lista la vitrina no inventa precio y ofrece buscarlo", () => {
    const html = render({});
    const showcases = html.slice(html.indexOf('<ul class="destacados"'), html.indexOf('id="precios"'));
    expect(showcases).not.toMatch(/\$\s?\d/);
    expect(showcases).not.toContain("cartel__precio");
    expect(showcases.match(/Buscar en la lista de precios/g)).toHaveLength(SHOWCASE_PRODUCTS.length);
  });

  it("con el producto en la lista la vitrina muestra su precio y su stock de hoy en el cartel", () => {
    const tofu = { presentation_id: "t1", product_id: "pt", product_name: "Tofu firme", brand_name: "Tofu Manía", category_name: "Refrigerados", presentation_name: "Paquete 300 g", sold_by_weight: false, price: 5200, availability: "ultimas" };
    const html = render({ products: groupProducts([tofu]) });
    expect(html).toContain('<p class="cartel"><span class="precio cartel__precio">$5.200</span><span class="cartel__presentacion">Paquete 300 g</span><span class="cartel__aviso">Últimas unidades</span></p>');
    expect(html.match(/cartel__precio/g)).toHaveLength(1);
    expect(html).toContain("Ver en la lista de precios");
  });

  it("el buscador de la portada muestra el precio de hoy de lo que coincide y manda a la lista", () => {
    // El texto del buscador vive en la página; acá se prueba la portada sola con una búsqueda.
    const html = renderToStaticMarkup(<Portada title="Comer rico y sano, todos los días." products={groupProducts(rows)} categories={[]} isLoading={false}
      search="almen" onSearch={() => undefined} onPickCategory={() => undefined} status="Actualizado recién" live whatsapp="https://wa.me/1" />);
    expect(html).toMatch(/<strong>Almendras<\/strong><span>Del local · Granel<\/span><\/span><span class="precio portada__precio">\$14\.800\/kg<\/span><span class="portada__aviso">Queda poco<\/span>/);
    expect(html).toContain('<a class="portada__mas" href="#precios">Ver en la lista de precios</a>');
    const none = renderToStaticMarkup(<Portada title="x" products={groupProducts(rows)} categories={[]} isLoading={false}
      search="kombucha" onSearch={() => undefined} onPickCategory={() => undefined} status="" live whatsapp="https://wa.me/1" />);
    expect(none).toContain("No encontramos «kombucha» en la lista de hoy.");
  });

  it("la portada trae los seis productos del estante, decorativos y con su archivo en public/portada", () => {
    const html = render({});
    const files = [...html.matchAll(/<img src="\/portada\/([a-z-]+)\.webp" alt=""/g)].map((m) => m[1]!);
    expect(files).toEqual(SHELF_ITEMS.map((item) => item.file));
    expect(files).toHaveLength(6);
    for (const file of files) expect(existsSync(join(root, `public/portada/${file}.webp`)), file).toBe(true);
    expect(html).toMatch(/<div class="estante" aria-hidden="true">/);
  });

  it("las fotos de las vitrinas están cargadas", () => {
    for (const product of SHOWCASE_PRODUCTS) {
      expect(existsSync(join(root, `public/productos/${product.slug}.webp`)), product.slug).toBe(true);
    }
  });

  it("los productos son su foto real: no se arman caras que no existen", () => {
    expect(siteCss).not.toMatch(/rotateY|preserve-3d/);
  });
});

