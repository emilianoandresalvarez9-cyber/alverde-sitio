/**
 * Marca de Alverde: el nombre en letra ancha y pesada, con «dietética natural» debajo, dentro de
 * un marco de doble filete como el de una etiqueta de frasco a granel. Es tipografía, no un
 * dibujo: se lee igual de chica en la cabecera que grande en el pie.
 */
export function Logo({ size = "chica", className }: { size?: "chica" | "grande"; className?: string }) {
  return (
    <span className={["marca", `marca--${size}`, className].filter(Boolean).join(" ")}>
      <span className="marca__nombre">alverde</span>
      <span className="marca__bajada">dietética natural</span>
    </span>
  );
}
