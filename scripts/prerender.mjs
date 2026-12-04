// Escribe la página ya armada dentro de dist/index.html (ver src/entry-server.tsx).
// Corre después de las dos builds de Vite: la del navegador (dist) y la del servidor (.tmp/ssr).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const ssrDir = join(root, "node_modules/.tmp/ssr");
const htmlPath = join(root, "dist/index.html");
const MARK = '<div id="root"></div>';

const { render, RUBROS, rubroPath, rubroTitle, rubroDescription } = await import(pathToFileURL(join(ssrDir, "entry-server.js")).href);
const template = readFileSync(htmlPath, "utf8");
if (!template.includes(MARK)) throw new Error(`prerender: no encontré ${MARK} en dist/index.html`);

function withPage(html, page) {
  if (/<script/i.test(page)) throw new Error("prerender: la página armada trae un <script>; la CSP sólo permite los del <head>.");
  return html.replace(MARK, `<div id="root">${page}</div>`);
}

/** Cambia el contenido de una etiqueta del <head>; si no la encuentra, corta la build. */
function replaceTag(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`prerender: no encontré ${pattern} en dist/index.html`);
  return html.replace(pattern, replacement);
}

const escapeAttr = (text) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const home = render();
writeFileSync(htmlPath, withPage(template, home));
console.log(`prerender: dist/index.html con la página armada (${Math.round(home.length / 1024)} KB)`);

// Una página por rubro, con su título, descripción y dirección canónica (src/modules/storefront/rubros.ts).
const siteUrl = /<link rel="canonical" href="([^"]+?)\/?" \/>/.exec(template)?.[1];
if (!siteUrl) throw new Error("prerender: no encontré la dirección canónica en dist/index.html");
for (const rubro of RUBROS) {
  const url = `${siteUrl}${rubroPath(rubro)}`;
  const title = escapeAttr(rubroTitle(rubro));
  const description = escapeAttr(rubroDescription(rubro));
  let html = template;
  html = replaceTag(html, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
  html = replaceTag(html, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${description}" />`);
  html = replaceTag(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`);
  html = replaceTag(html, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`);
  html = replaceTag(html, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${title}" />`);
  html = replaceTag(html, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${description}" />`);
  const dir = join(root, "dist", rubroPath(rubro));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), withPage(html, render(rubro)));
}
console.log(`prerender: ${RUBROS.length} páginas de rubro en dist/rubros/`);
rmSync(ssrDir, { recursive: true, force: true });
