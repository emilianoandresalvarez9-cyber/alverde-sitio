# Alverde · sitio público

El sitio de la dietética Alverde: portada, productos destacados, novedades y la lista de precios
en vivo. Es un proyecto aparte del sistema de caja y stock
([Alverdesystem](https://github.com/emilianoandresalvarez9-cyber/Alverdesystem)).

## Cómo se conecta con el sistema

El sitio no tiene base propia. Lee la del sistema con la clave pública, y sólo puede ejecutar tres
consultas de sólo lectura que el sistema publica para visitantes sin cuenta:

| Consulta | Qué devuelve |
|---|---|
| `public_branches()` | Sucursales abiertas, con nombre y dirección |
| `public_price_list(p_branch_id)` | Productos con precio, disponibilidad (disponible, últimas, sin stock), foto y descripción |
| `public_showcase()` | Vitrinas Destacados y Novedades que arma Administración: producto, texto y foto |

Ese es el contrato entre los dos proyectos. Está escrito en `src/shared/supabase/database.types.ts`.
Si en el sistema cambia una columna de esas consultas, hay que cambiar ese archivo y
`src/modules/storefront/priceList.ts` en el mismo momento: acá no hay prueba que avise sola.

El sitio no lee tablas, costos, clientes ni ventas, y no tiene inicio de sesión.

## Correrlo

```bash
npm install
cp .env.example .env    # completar con la URL y la clave PÚBLICA del proyecto de Supabase
npm run dev
```

`npm run verify` corre tipos, pruebas y la build.

## Publicarlo en Cloudflare Pages

1. Workers & Pages → Create → Pages → Connect to Git → este repositorio.
2. Build command: `npm run build`. Build output directory: `dist`.
3. Variables de entorno (Production y Preview):
   - `VITE_SUPABASE_URL`: la URL del proyecto de Supabase del sistema.
   - `VITE_SUPABASE_ANON_KEY`: la clave **pública** (anon / publishable). Nunca la `service_role`:
     la build se corta si detecta una clave secreta.
   - `VITE_SISTEMA_URL` (opcional): adónde lleva «Ingreso del personal».
   - `VITE_SITIO_URL` (opcional): la dirección pública del sitio, para la vista previa al
     compartirlo por WhatsApp o redes. Si falta, `https://alverde-sitio.pages.dev`.

La build escribe `_headers` con las cabeceras de seguridad; Cloudflare las aplica solo.

## Qué cambiar sin tocar el diseño

- Vitrinas: se arman en el sistema, Administración → Vitrinas del sitio (producto, foto y texto). Mientras una vitrina esté vacía allá, el sitio muestra la de siempre de `src/modules/storefront/shopInfo.ts`.
- Horarios y teléfono: `src/modules/storefront/shopInfo.ts`.
- Fotos fijas: `public/productos/` (ver `LEEME.txt`) y `public/portada/`.

## De dónde viene

Se separó del repositorio del sistema el 29/11/2026. Los estilos base (`src/styles/`) y los
componentes de `src/shared/ui/` son una copia de los del sistema a esa fecha; desde entonces
cada proyecto sigue por su lado.
