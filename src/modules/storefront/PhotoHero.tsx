import type { ReactNode } from "react";

/** Foto de la portada (public/portada/). Generada con ChatGPT el 29/11/2026: no es el local. */
export const HERO_PHOTO = "/portada/portada-granos.webp";
export const HERO_PHOTO_MEDIUM = "/portada/portada-granos-1280.webp";
export const HERO_PHOTO_SMALL = "/portada/portada-granos-800.webp";
/** Mismo srcset que el preload de index.html: si no coinciden, el navegador baja la foto dos veces. */
export const HERO_SRCSET = `${HERO_PHOTO_SMALL} 800w, ${HERO_PHOTO_MEDIUM} 1280w, ${HERO_PHOTO} 2560w`;

/**
 * Portada: una mesa de alimentos naturales sobre el mismo lima de la marca, con luz de mañana, y
 * el eslogan en el centro, donde la foto deja aire a propósito. La foto es decorativa.
 */
export function PhotoHero({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="portada portada--foto" aria-labelledby="sitio-titulo">
      <img
        className="portada__foto"
        src={HERO_PHOTO}
        alt=""
        srcSet={HERO_SRCSET}
        sizes="100vw"
        width={2560}
        height={1445}
        decoding="async"
        fetchPriority="high"
      />
      <div className="portada__mosaico" aria-hidden="true"><span /><span /></div>
      <div className="portada__texto">
        <h1 className="portada__titulo" id="sitio-titulo">{title}</h1>
        {children}
      </div>
    </section>
  );
}
