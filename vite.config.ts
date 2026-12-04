/// <reference types="vitest" />
import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { findSecretKeys, isSecretSupabaseKey } from "./src/shared/config/secretKeys";
import { headersFile, inlineScriptHashes } from "./scripts/securityHeaders";
import { jsonLdScript, localBusiness, robotsTxt, sitemapXml } from "./scripts/seo";

/**
 * Credenciales: las variables `VITE_*` quedan escritas en el JavaScript publicado. Si alguien
 * pega la clave secreta de Supabase (service_role / sb_secret_) en VITE_SUPABASE_ANON_KEY u otra
 * variable, cualquiera que abra el sitio podría leer y escribir toda la base salteando RLS.
 * La build se corta antes de generar o publicar nada, y nombra la variable sin mostrar la clave.
 */
export function noSecretKeysInBundle(): Plugin {
  return {
    name: "alverde-no-secret-keys",
    configResolved(config) {
      for (const [name, value] of Object.entries(config.env)) {
        if (typeof value !== "string" || !name.startsWith("VITE_")) continue;
        if (isSecretSupabaseKey(value) || findSecretKeys(value).length > 0) {
          throw new Error(
            `${name} tiene una clave SECRETA de Supabase (service_role / sb_secret_). Todo lo que empieza con VITE_ ` +
              "se publica dentro del sitio. Usá la clave pública anon/publishable y rotá la secreta en Supabase → Project Settings → API."
          );
        }
      }
    },
    generateBundle(_options, bundle) {
      for (const file of Object.values(bundle)) {
        const text = file.type === "chunk" ? file.code : typeof file.source === "string" ? file.source : "";
        const found = findSecretKeys(text);
        if (found.length > 0) {
          this.error(`${file.fileName} contiene ${found.join(" y ")} de Supabase. No se publica una build con claves secretas.`);
        }
      }
    }
  };
}

/**
 * Cabeceras de seguridad (scripts/securityHeaders.ts): escribe `_headers` en la raíz de la build,
 * que Cloudflare Pages aplica a todo el sitio. Corre después de que Vite arma los HTML, así toma
 * el hash de cada script en línea que quedó en ellos (hoy, el del tema).
 */
export function securityHeaders(): Plugin {
  let supabaseUrl: string | undefined;
  return {
    name: "alverde-security-headers",
    apply: "build",
    enforce: "post",
    configResolved(config) {
      const value = config.env.VITE_SUPABASE_URL;
      supabaseUrl = typeof value === "string" ? value : undefined;
    },
    generateBundle(_options, bundle) {
      const hashes: string[] = [];
      for (const file of Object.values(bundle)) {
        if (file.type === "asset" && file.fileName.endsWith(".html") && typeof file.source === "string") {
          hashes.push(...inlineScriptHashes(file.source));
        }
      }
      this.emitFile({ type: "asset", fileName: "_headers", source: headersFile({ scriptHashes: hashes, supabaseUrl }) });
    }
  };
}

/** Dirección pública del sitio, para las vistas previas de WhatsApp y redes (og:url, og:image). */
export const DEFAULT_SITIO_URL = "https://alverde-sitio.pages.dev";

/**
 * Escribe la dirección del sitio en index.html (%SITIO_URL%). Las vistas previas de WhatsApp,
 * Facebook e Instagram sólo leen imágenes con la dirección completa. Si el sitio pasa a un
 * dominio propio, se cambia con la variable VITE_SITIO_URL sin tocar el código.
 */
export function resolveSiteUrl(value: unknown): string {
  if (typeof value === "string" && /^https:\/\/[^\s"<>]+$/.test(value.trim())) return value.trim().replace(/\/+$/, "");
  return DEFAULT_SITIO_URL;
}

export function siteUrl(): Plugin {
  let url = DEFAULT_SITIO_URL;
  return {
    name: "alverde-site-url",
    configResolved(config) {
      url = resolveSiteUrl(config.env.VITE_SITIO_URL);
    },
    transformIndexHtml(html) {
      return html.replaceAll("%SITIO_URL%", url);
    }
  };
}

/**
 * Para Google y los buscadores (scripts/seo.ts): la ficha del local en JSON-LD dentro del <head>,
 * y robots.txt y sitemap.xml en la raíz de la build, con la dirección pública del sitio.
 */
export function seo(): Plugin {
  let url = DEFAULT_SITIO_URL;
  let isSsr = false;
  return {
    name: "alverde-seo",
    apply: "build",
    configResolved(config) {
      url = resolveSiteUrl(config.env.VITE_SITIO_URL);
      isSsr = Boolean(config.build.ssr);
    },
    transformIndexHtml(html) {
      return html.replace("</head>", `  ${jsonLdScript(localBusiness(url))}\n  </head>`);
    },
    generateBundle() {
      if (isSsr) return;
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robotsTxt(url) });
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemapXml(url, new Date()) });
    }
  };
}

export default defineConfig(({ isSsrBuild }) => ({
  // La build del servidor (scripts/prerender.mjs) sólo arma el HTML: no copia public/.
  build: { copyPublicDir: !isSsrBuild },
  test: {
    exclude: ["**/node_modules/**", "**/dist/**"]
  },
  plugins: [react(), siteUrl(), seo(), noSecretKeysInBundle(), securityHeaders()]
}));
