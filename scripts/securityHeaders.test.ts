import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "./securityHeaders";

const directive = (csp: string, name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

describe("Content-Security-Policy del sitio", () => {
  const csp = contentSecurityPolicy({ scriptHashes: [], supabaseUrl: "https://abcd.supabase.co" });

  it("las imágenes vienen del sitio o del Storage del proyecto configurado, de ningún otro lado", () => {
    expect(directive(csp, "img-src")).toBe("img-src 'self' data: blob: https://abcd.supabase.co");
  });

  it("los datos sólo van al sitio y al proyecto configurado", () => {
    expect(directive(csp, "connect-src")).toBe("connect-src 'self' https://abcd.supabase.co wss://abcd.supabase.co");
  });
});
