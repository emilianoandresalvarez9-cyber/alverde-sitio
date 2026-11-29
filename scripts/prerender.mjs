// Escribe la página ya armada dentro de dist/index.html (ver src/entry-server.tsx).
// Corre después de las dos builds de Vite: la del navegador (dist) y la del servidor (.tmp/ssr).
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const ssrDir = join(root, "node_modules/.tmp/ssr");
const htmlPath = join(root, "dist/index.html");
const MARK = '<div id="root"></div>';

const { render } = await import(pathToFileURL(join(ssrDir, "entry-server.js")).href);
const page = render();
if (/<script/i.test(page)) throw new Error("prerender: la página armada trae un <script>; la CSP sólo permite los del <head>.");
const html = readFileSync(htmlPath, "utf8");
if (!html.includes(MARK)) throw new Error(`prerender: no encontré ${MARK} en dist/index.html`);
writeFileSync(htmlPath, html.replace(MARK, `<div id="root">${page}</div>`));
rmSync(ssrDir, { recursive: true, force: true });
console.log(`prerender: dist/index.html con la página armada (${Math.round(page.length / 1024)} KB)`);
