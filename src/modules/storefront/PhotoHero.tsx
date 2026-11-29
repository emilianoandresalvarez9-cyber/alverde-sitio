import type { ReactNode } from "react";

/** Foto de la portada (public/portada/). Generada con ChatGPT el 29/11/2026: no es el local. */
export const HERO_PHOTO = "/portada/portada-granos.webp";

/**
 * Portada: una mesa de alimentos naturales sobre el mismo lima de la marca, con luz de mañana, y
 * el eslogan en el centro, donde la foto deja aire a propósito. La foto es decorativa.
 */
export function PhotoHero({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="portada portada--foto" aria-labelledby="sitio-titulo">
      <img className="portada__foto" src={HERO_PHOTO} alt="" decoding="async" fetchPriority="high" />
      <div className="portada__texto">
        <h1 className="portada__titulo" id="sitio-titulo">{title}</h1>
        {children}
      </div>
    </section>
  );
}
