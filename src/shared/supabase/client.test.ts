import { describe, expect, it, vi } from "vitest";
import { callRpc, RpcError } from "./client";

const ok = (body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
const config = (fetcher: typeof fetch, timeoutMs?: number) => ({ url: "https://abc.supabase.co/", key: "clave-publica-de-prueba", fetcher, timeoutMs });

describe("callRpc", () => {
  it("llama a /rest/v1/rpc/<nombre> por POST con la clave pública, como supabase-js", async () => {
    const fetcher = ok([{ id: "b1", name: "Centro", address: null }]);
    const data = await callRpc("public_branches", {}, config(fetcher as unknown as typeof fetch));
    expect(data).toEqual([{ id: "b1", name: "Centro", address: null }]);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://abc.supabase.co/rest/v1/rpc/public_branches");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ apikey: "clave-publica-de-prueba", Authorization: "Bearer clave-publica-de-prueba" });
    expect(init.body).toBe("{}");
  });

  it("manda los argumentos en el cuerpo", async () => {
    const fetcher = ok([]);
    await callRpc("public_price_list", { p_branch_id: "b2" }, config(fetcher as unknown as typeof fetch));
    expect((fetcher.mock.calls[0] as unknown as [string, RequestInit])[1].body).toBe('{"p_branch_id":"b2"}');
  });

  it("falla si la base responde con error o con algo que no es una lista", async () => {
    const error = vi.fn(async () => new Response("{}", { status: 404 }));
    await expect(callRpc("public_showcase", {}, config(error as unknown as typeof fetch))).rejects.toBeInstanceOf(RpcError);
    await expect(callRpc("public_showcase", {}, config(ok({ message: "x" }) as unknown as typeof fetch))).rejects.toThrow(/no devolvió una lista/);
  });

  it("corta una consulta que no responde", async () => {
    const hang = vi.fn((_url: string, init: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(new DOMException("abort", "AbortError")));
    }));
    await expect(callRpc("public_branches", {}, config(hang as unknown as typeof fetch, 20))).rejects.toThrow(/tardó demasiado/);
  });

  it("no usa nunca una clave secreta", async () => {
    const fetcher = ok([]);
    await expect(callRpc("public_branches", {}, { url: "https://abc.supabase.co", key: "sb_secret_abcdefghijklmnopqrstuvwxyz012345", fetcher: fetcher as unknown as typeof fetch })).rejects.toThrow(/secreta/);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
