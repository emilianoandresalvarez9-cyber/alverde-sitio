# Product

<!-- impeccable:product-schema 1 -->

> Escrito desde el repositorio y lo que pidió el dueño en el hilo del proyecto (29/11/2026).
> Lo marcado como *(inferido)* sale del código, no de una respuesta del dueño.

## Platform

web

## Users
- Vecinos y clientes de la dietética Alverde (Buenos Aires) que quieren saber, antes de ir o
  mientras están en el local, si hay un producto y a cuánto está. Mayoría desde el celular *(inferido)*.
- El personal entra al sistema de caja desde el pie de página; no es el público de este sitio.

## Product Purpose
Sitio público de una dietética de barrio: portada, vitrinas Destacados y Novedades que arma
Administración, lista de precios en vivo por rubro y horarios y contacto. Éxito: que el
visitante encuentre el producto y el precio de hoy, y que escriba por WhatsApp o vaya al local.

## Positioning
La lista de precios sale directamente de la caja del local (Supabase `public_price_list`), así
que está al día minuto a minuto, con disponibilidad («quedan pocas», «sin stock»). Ninguna
plantilla de tienda puede decir eso con verdad.

## Operating Context
- Dietética física: productos sueltos a granel y envasados, rubros, presentaciones por peso.
- Contacto por teléfono y WhatsApp; no hay compra en línea ni carrito.
- Sin inicio de sesión. Sólo lee `public_branches`, `public_price_list` y `public_showcase`.

## Capabilities and Constraints
- React 19 + Vite, una sola página (`src/pages/PublicPricesPage.tsx`).
- CSP con `font-src 'self'`: toda tipografía va autoalojada.
- Tema claro y oscuro (`alverde-botanical`, `midnight-bio`, `localStorage["alverde-tema"]`).
- Español rioplatense con voseo, sin emojis.

## Brand Commitments
- Nombre: «alverde», en minúscula. Rubro: dietética natural.
- Lo que el sitio tiene que transmitir (dueño, 29/11/2026): tranquilidad, salud, bienestar y
  felicidad. Nada brutalista ni tipografía que busque impacto.
- Se conserva el diseño actual (lima #e1ff82 con verde bosque, Fraunces suave, Manrope): el dueño
  lo eligió sobre una prueba de «etiqueta de almacén» con letra condensada que rechazó.
- Lo que falta es identidad propia en el logo y en las imágenes (portada y productos), que hoy
  se ven genéricos.

## Evidence on Hand
- Fotos recortadas de productos reales: `public/portada/`, `public/productos/`.
- Horarios y teléfono reales: `src/modules/storefront/shopInfo.ts`.
- No hay testimonios, reseñas, premios ni historia del local: no inventarlos.

## Product Principles
1. El precio de hoy es el protagonista: todo lleva a la lista.
2. Se tiene que sentir como un local de barrio de verdad, no como una cadena ni una plantilla.
3. Rápido y legible en un celular, con sol o en el pasillo del local.
4. Nada que el local no pueda sostener: sin promesas de envío, ofertas ni reseñas inventadas.
