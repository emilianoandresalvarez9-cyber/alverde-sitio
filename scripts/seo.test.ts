import { describe, expect, it } from "vitest";
import { OPENING_HOURS, PHONE_DISPLAY, phoneDigits } from "../src/modules/storefront/shopInfo";
import { SHOP, jsonLdScript, localBusiness, robotsTxt, sitemapXml } from "./seo";

const URL_SITIO = "https://alverde-sitio.pages.dev";

describe("lo que leen los buscadores", () => {
  it("la ficha del local tiene el mismo teléfono y horario que muestra el sitio", () => {
    expect(SHOP.telephone).toBe(`+${phoneDigits(PHONE_DISPLAY)}`);
    expect(OPENING_HOURS).toEqual([
      { days: "Lunes a sábado", hours: "9 a 21 h" },
      { days: "Domingos y feriados", hours: "9 a 14 h" }
    ]);
    expect(SHOP.hours).toEqual([
      { dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:00", closes: "21:00" },
      { dayOfWeek: ["Sunday"], opens: "09:00", closes: "14:00" }
    ]);
  });

  it("la ficha es un local de schema.org con dirección y direcciones absolutas", () => {
    const data = localBusiness(URL_SITIO);
    expect(data["@type"]).toBe("Store");
    expect(data.url).toBe(`${URL_SITIO}/`);
    expect(data.image).toBe(`${URL_SITIO}/portada/compartir.jpg`);
    expect(data.address).toMatchObject({ "@type": "PostalAddress", streetAddress: "Estero Bellaco 433", addressLocality: "Ciudadela", addressCountry: "AR" });
  });

  it("el JSON-LD no puede cerrar el <script> aunque un texto traiga «</script>»", () => {
    const html = jsonLdScript({ name: "</script><script>alert(1)</script>" });
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    expect(JSON.parse(html.replace(/^<script[^>]*>|<\/script>$/g, ""))).toEqual({ name: "</script><script>alert(1)</script>" });
  });

  it("robots.txt deja pasar a todos y señala el sitemap", () => {
    expect(robotsTxt(URL_SITIO)).toContain(`Sitemap: ${URL_SITIO}/sitemap.xml`);
    expect(robotsTxt(URL_SITIO)).toContain("Allow: /");
  });

  it("sitemap.xml lista la portada con la fecha de la build", () => {
    const xml = sitemapXml(URL_SITIO, new Date("2026-12-04T10:00:00Z"));
    expect(xml).toContain(`<loc>${URL_SITIO}/</loc>`);
    expect(xml).toContain(`<loc>${URL_SITIO}/rubros/frutos-secos/</loc>`);
    expect(xml).toContain("<lastmod>2026-12-04</lastmod>");
  });
});
