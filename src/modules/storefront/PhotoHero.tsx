import type { ReactNode } from "react";

/** Foto de la portada (public/portada/). Generada con ChatGPT el 29/11/2026: no es el local. */
export const HERO_PHOTO = "/portada/portada-granos.webp";
export const HERO_PHOTO_SMALL = "/portada/portada-granos-1280.webp";

/**
 * Portada: una mesa de alimentos naturales sobre el mismo lima de la marca, con luz de mañana, y
 * el eslogan en el centro, donde la foto deja aire a propósito. La foto es decorativa.
 */
export function PhotoHero({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="portada portada--foto" aria-labelledby="sitio-titulo">
      <img
        className="portada__foto"
        src={HERO_PHOTO}
        alt=""
        srcSet={`${HERO_PHOTO_SMALL} 1280w, ${HERO_PHOTO} 2560w`}
        sizes="100vw"
        width={2560}
        height={1445}
        decoding="async"
        fetchPriority="high"
      />
      <div className="portada__texto">
        <h1 className="portada__titulo" id="sitio-titulo">{title}</h1>
        {children}
      </div>
    </section>
  );
}
