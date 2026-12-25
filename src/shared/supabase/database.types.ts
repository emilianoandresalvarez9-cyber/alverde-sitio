/**
 * El contrato entre este sitio y la base del sistema Alverde: las tres consultas públicas que
 * puede ejecutar un visitante sin cuenta. Están definidas en el repositorio del sistema
 * (supabase/migrations/20261127130000_lista_de_precios_publica.sql y
 * 20261129160000_vitrinas_del_sitio.sql). Si allá cambian sus
 * columnas, hay que cambiar este archivo y `priceList.ts` en el mismo momento.
 */
export type Database = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: {
      public_branches: {
        Args: Record<string, never>;
        Returns: { id: string; name: string; address: string | null }[];
      };
      public_price_list: {
        Args: { p_branch_id?: string };
        Returns: {
          presentation_id: string;
          product_id: string;
          product_name: string;
          brand_name: string | null;
          category_name: string | null;
          presentation_name: string;
          sold_by_weight: boolean;
          price: number;
          availability: string;
          photo_path: string | null;
          description: string | null;
        }[];
      };
      public_showcase: {
        Args: Record<string, never>;
        Returns: {
          section: string;
          position: number;
          product_id: string;
          product_name: string;
          brand_name: string | null;
          story: string | null;
          photo_path: string | null;
        }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
