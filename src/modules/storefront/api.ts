import { callRpc } from "../../shared/supabase/client";
import { groupProducts, type PublicBranch, type PublicProduct } from "./priceList";
import { toShowcases, type Showcases } from "./showcase";

/** Sucursales abiertas (nombre y dirección). No necesita sesión. */
export async function fetchPublicBranches(): Promise<PublicBranch[]> {
  const data = await callRpc("public_branches");
  return data.map((b) => ({ id: b.id, name: b.name, address: b.address || null }));
}

/** Precios y disponibilidad de una sucursal; sin sucursal, la principal. No necesita sesión. */
export async function fetchPublicPriceList(branchId: string | null): Promise<PublicProduct[]> {
  return groupProducts(await callRpc("public_price_list", branchId ? { p_branch_id: branchId } : {}));
}

/** Las vitrinas que armó Administración, con la URL de cada foto. No necesita sesión. */
export async function fetchShowcases(supabaseUrl: string): Promise<Showcases> {
  return toShowcases(await callRpc("public_showcase"), supabaseUrl);
}
