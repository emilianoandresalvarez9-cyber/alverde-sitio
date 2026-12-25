import { type CSSProperties, type FormEvent, useEffect, useRef, useState } from "react";
import { EmptyState, Icon, Message, SelectField, TextField } from "../shared/ui";
import { ThemeToggle } from "../shared/theme/ThemeToggle";
import { usePriceList } from "../modules/storefront/usePriceList";
import { PhotoHero } from "../modules/storefront/PhotoHero";
import { AlverdeLogo } from "../modules/storefront/AlverdeLogo";
import { ProductShowcase } from "../modules/storefront/ProductShowcase";
import { PresentationList, ProductSheet } from "../modules/storefront/ProductSheet";
import { NoveltyGrid } from "../modules/storefront/NoveltyGrid";
import { fetchShowcases } from "../modules/storefront/api";
import { productForShowcase, withFallback, type Showcases } from "../modules/storefront/showcase";
import { env } from "../shared/config/env";
import { FEATURED_PRODUCTS, MAIN_BRANCH, NEW_PRODUCTS, mapsHref, OPENING_HOURS, STAFF_URL, PHONE_DISPLAY, WHATSAPP_GREETING, productOrderMessage, telHref, whatsappHref, type FeaturedProduct } from "../modules/storefront/shopInfo";
import { RUBROS, rubroPath, type Rubro } from "../modules/storefront/rubros";
import {
  EMPTY_PRICE_FILTERS,
  liveOffer,
  categoriesOf,
  countText,
  filterProducts,
  groupByCategory,
  type PriceListFilters,
  productPhotoUrl,
  type PublicProduct
} from "../modules/storefront/priceList";

/**
 * Sitio público de la dietética. La portada presenta la marca; debajo, la lista de precios se
 * lee como la de un local: por rubro, con el precio a la derecha, y avisa sólo lo que no es
 * normal (quedan pocas, no hay). No pide sesión y muestra sólo lo que la base publica (RNF-04).
 */
export function PublicPricesPage({ rubro }: { rubro?: Rubro } = {}) {
  const { products, branches, branchId, setBranchId, isLoading, failed, updatedAt, now, changed } = usePriceList();
  // En una página de rubro (/rubros/<slug>/) la lista arranca filtrada por ese rubro.
  const [filters, setFiltersState] = useState<PriceListFilters>(rubro ? { ...EMPTY_PRICE_FILTERS, category: rubro.name } : EMPTY_PRICE_FILTERS);
  // Marca dónde empiezan los filtros (que después se quedan pegados arriba al bajar).
  const listTop = useRef<HTMLDivElement>(null);
  /**
   * Cambia los filtros y, si el visitante estaba más abajo, en medio de la lista, la sube hasta
   * el principio: si no, el resultado nuevo (más corto) queda arriba, fuera de la pantalla.
   */
  const setFilters = (next: PriceListFilters) => {
    setFiltersState(next);
    const top = listTop.current?.getBoundingClientRect().top;
    if (top !== undefined && top < 0) listTop.current?.scrollIntoView({ block: "start" });
  };
  const filtering = filters.search.trim() !== "" || filters.category !== "" || filters.onlyAvailable;
  const clearFilters = () => setFilters(EMPTY_PRICE_FILTERS);
  // Las vitrinas que armó Administración; si no armó ninguna o falla la consulta, las de siempre.
  const [showcases, setShowcases] = useState<Showcases | null>(null);
  useEffect(() => {
    let alive = true;
    fetchShowcases(env.supabaseUrl).then((loaded) => { if (alive) setShowcases(loaded); }, () => undefined);
    return () => { alive = false; };
  }, []);
  // Quien llega desde Google a una página de rubro viene por la lista: se la mostramos de entrada.
  useEffect(() => {
    if (rubro && !window.location.hash) document.getElementById("precios")?.scrollIntoView({ block: "start" });
  }, [rubro]);
  // «Hoy, sábado, abrimos…» se calcula en el navegador: la página se prerenderiza en la build.
  const [today, setToday] = useState("Abrimos todos los días.");
  useEffect(() => { setToday(todayLine()); }, []);
  const featured = withFallback(showcases?.destacados, FEATURED_PRODUCTS);
  const novelties = withFallback(showcases?.novedades, NEW_PRODUCTS);

  // El producto abierto. Se busca en la lista por id para que su precio siga al día, y al cerrar
  // queda dibujado: así el diálogo se cierra solo y el cursor vuelve al producto que lo abrió.
  const [sheet, setSheet] = useState<{ id: string; open: boolean } | null>(null);
  const sheetProduct = products.find((p) => p.id === sheet?.id);
  const closeSheet = () => setSheet((current) => current && { ...current, open: false });

  const categories = categoriesOf(products);
  const visible = filterProducts(products, filters);
  const groups = groupByCategory(visible);
  const currentBranch = branches.find((b) => b.id === branchId) ?? branches[0];
  // Mientras llega la base (y en el HTML que leen los buscadores), la dirección de la Casa central.
  const fromBase = branches.filter((b): b is typeof b & { address: string } => Boolean(b.address));
  const located = fromBase.length > 0 ? fromBase : [MAIN_BRANCH];
  const live = updatedAt !== null && !failed;
  const whatsapp = whatsappHref(WHATSAPP_GREETING);
  // Las vitrinas muestran el precio y el stock de hoy del producto, si el local lo tiene cargado.
  const offerFor = (product: FeaturedProduct) => liveOffer(productForShowcase(products, product));
  // El buscador de la cabecera escribe en el de la lista (y busca en todos los rubros); al
  // enviar, baja hasta ella y el cursor pasa al buscador de la lista, que es el que queda a la vista.
  const goToList = (event: FormEvent) => {
    event.preventDefault();
    document.getElementById("precios")?.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById(LIST_SEARCH_ID)?.focus({ preventScroll: true });
  };
  // «Ver en la lista»: deja la lista filtrada por ese producto, sin rubro ni filtro de stock.
  const seeInList = (product: FeaturedProduct) => setFilters({ ...EMPTY_PRICE_FILTERS, search: productForShowcase(products, product)?.name ?? product.name });

  return (
    <div className="sitio">
      <a className="sitio__saltar" href="#precios">Saltar a la lista de precios</a>
      <div className="sitio__entrada">
        <div className="sitio__aviso">
          <div className="sitio__ancho sitio__aviso-fila">
            <p>{OPENING_HOURS.map((row) => <span key={row.days}>{row.days}, {row.hours}</span>)}</p>
            <a href={telHref()}>{PHONE_DISPLAY}</a>
          </div>
        </div>

        <header className="sitio__cabecera">
          <div className="sitio__ancho sitio__barra">
            <nav className="sitio__nav" aria-label="Secciones">
              <a href="#productos">Destacados</a>
              <a href="#novedades">Novedades</a>
              <a href="#precios">Lista de precios</a>
              <a href="#contacto">Horarios y contacto</a>
            </nav>
            <a className="sitio__marca" href="/" aria-label="Alverde, dietética natural">
              <AlverdeLogo className="sitio__logo" />
            </a>
            <form className="sitio__busqueda" role="search" onSubmit={goToList}>
              <label className="visualmente-oculto" htmlFor="sitio-busqueda">Buscar un producto</label>
              <input id="sitio-busqueda" type="search" placeholder="¿Qué estás buscando?" value={filters.search}
                onChange={(event) => setFilters({ ...filters, search: event.target.value, category: "" })} />
              <button type="submit" aria-label="Buscar en la lista de precios"><Icon name="search" /></button>
            </form>
          </div>
        </header>

        <PhotoHero title={<><span className="portada__renglon">Comer rico y <span className="portada__junto"><span className="portada__trazo">sano<svg className="tiza" viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true"><defs><filter id="crayon" x="-4%" y="-80%" width="108%" height="260%" colorInterpolationFilters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.12 0.7" numOctaves="3" seed="7" result="borde" /><feDisplacementMap in="SourceGraphic" in2="borde" scale="3" xChannelSelector="R" yChannelSelector="G" result="aspero" /><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="3" result="grano" /><feColorMatrix in="grano" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4 0 0 0 2.95" result="huecos" /><feComposite in="aspero" in2="huecos" operator="in" /></filter><mask id="tiza-mascara" maskUnits="userSpaceOnUse" x="0" y="-10" width="200" height="44"><path className="tiza__revela" d="M3 15 C 40 7, 90 5, 130 9 S 185 14, 197 7" pathLength={1} /></mask></defs><g mask="url(#tiza-mascara)"><g filter="url(#crayon)"><path className="tiza__pasada tiza__pasada--1" d="M3 15 C 40 7, 90 5, 130 9 S 185 14, 197 7" /></g></g></svg></span>,</span></span> <span className="portada__renglon">todos los días.</span></>}>
          <p className="portada__dato" role="status">
            <span className={live ? "sitio__vivo" : "sitio__vivo sitio__vivo--sin"} aria-hidden="true" />
            {live ? "Actualizado" : isLoading ? "Cargando…" : "Sin conexión"}
          </p>
          <p className="portada__bajada">
            Mirá qué hay hoy en el local y a cuánto está. La lista sale de nuestra caja, así que
            siempre está al día.
          </p>
          <div className="portada__acciones">
            <a className="portada__accion" href="#precios">Ver la lista de precios</a>
            <a className="portada__enlace" href={whatsapp} target="_blank" rel="noopener noreferrer">o escribinos por WhatsApp</a>
          </div>
        </PhotoHero>
      </div>

      <main className="sitio__contenido">
        <section className="declaracion" aria-label="Cómo funciona la lista">
          <div className="sitio__ancho">
          <p className="declaracion__texto">
            {"Los precios de esta página salen de la misma caja donde pagás. Si se vende el último frasco, acá se ve.".split(" ").map((word, i) => <span key={i} className="declaracion__palabra" style={{ "--i": i } as CSSProperties}>{word} </span>)}
          </p>
          </div>
        </section>

        <section className="sitio__ancho sitio__seccion" id="productos" aria-labelledby="destacados-titulo">
          <div className="sitio__encabezado">
            <h2 className="sitio__subtitulo" id="destacados-titulo">Destacados</h2>
          </div>
          <ProductShowcase key={featured.map((p) => p.slug).join()} label="Productos destacados" products={featured} offerFor={offerFor} offersLoading={isLoading} onSeeInList={seeInList} />
        </section>

        <section className="sitio__ancho sitio__seccion" id="novedades" aria-labelledby="novedades-titulo">
          <div className="sitio__encabezado">
            <h2 className="sitio__subtitulo" id="novedades-titulo">Novedades</h2>
          </div>
          <NoveltyGrid products={novelties} offerFor={offerFor} offersLoading={isLoading} onSeeInList={seeInList} />
        </section>

        <section className="sitio__ancho sitio__seccion" id="precios" aria-labelledby="precios-titulo">
          <div className="sitio__encabezado">
            <h2 className="sitio__subtitulo" id="precios-titulo">{rubro ? `${rubro.name}: precios de hoy` : "Lista de precios"}</h2>
            <p className="sitio__estado" role="status">
              <span className={live ? "sitio__vivo" : "sitio__vivo sitio__vivo--sin"} aria-hidden="true" />
              {updatedAt === null
                ? (failed ? "Sin conexión con el local" : "Cargando precios…")
                : "Actualizado"}
            </p>
          </div>

          {failed && updatedAt !== null && (
            <Message tone="aviso">No pudimos actualizar la lista. Mostramos la última que llegó; se vuelve a intentar sola.</Message>
          )}

          <div className="lista-ancla" ref={listTop} aria-hidden="true" />
          <div className="lista-filtros">
          <div className="lista-barra">
            <TextField
              id={LIST_SEARCH_ID}
              label="Buscar un producto"
              hideLabel
              icon="search"
              type="search"
              placeholder="Buscar por producto, marca o rubro"
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value })}
            />
            {branches.length > 1 && (
              <SelectField label="Sucursal" inline value={currentBranch?.id ?? ""} onChange={(event) => setBranchId(event.target.value)}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </SelectField>
            )}
            <label className="lista-barra__stock">
              <input type="checkbox" checked={filters.onlyAvailable}
                onChange={(event) => setFilters({ ...filters, onlyAvailable: event.target.checked })} />
              Sólo lo que hay en stock
            </label>
          </div>

          {categories.length > 1 && (
            <div className="rubros" role="group" aria-label="Rubros">
              <button type="button" className="rubro" aria-pressed={filters.category === ""}
                onClick={() => setFilters({ ...filters, category: "" })}>Todo</button>
              {categories.map((category) => (
                <button key={category} type="button" className="rubro" aria-pressed={filters.category === category}
                  onClick={() => setFilters({ ...filters, category })}>{category}</button>
              ))}
            </div>
          )}
          </div>

          {isLoading && <PriceListSkeleton />}

          {!isLoading && failed && updatedAt === null && (
            <>
              <Message tone="error">No pudimos traer la lista de precios. Revisá tu conexión; la página vuelve a intentar sola.</Message>
              <PriceListSkeleton />
            </>
          )}

          {!isLoading && updatedAt !== null && products.length === 0 && (
            <EmptyState title="Todavía no hay productos publicados" icon="storefront">
              Cuando el local cargue productos con precio, aparecen acá.
            </EmptyState>
          )}

          {!isLoading && products.length > 0 && visible.length === 0 && (
            <EmptyState title="Sin resultados" icon="search" action={<button type="button" className="boton boton--secundario" onClick={clearFilters}>Ver toda la lista</button>}>
              Probá con otra palabra o quitá los filtros.
            </EmptyState>
          )}

          {!isLoading && visible.length > 0 && (
            <>
              <div className="precios">
                {groups.map((group) => (
                  <section key={group.category} className="precios__rubro" aria-label={group.category}>
                    <h3 className="precios__titulo">{group.category}</h3>
                    <ul className="precios__lista">
                      {group.products.map((product) => <PriceRows key={product.id} product={product} changed={changed} onOpen={() => setSheet({ id: product.id, open: true })} />)}
                    </ul>
                  </section>
                ))}
              </div>
              <p className="sitio__nota lista-pie">
                <span>{countText(visible.length, products.length)}</span>
                {filtering && <button type="button" className="lista-pie__todo" onClick={clearFilters}>Ver toda la lista</button>}
              </p>
            </>
          )}
        </section>

        <section className="contacto-banda" id="contacto" aria-labelledby="contacto-titulo">
          <div className="sitio__ancho sitio__seccion">
          <h2 className="sitio__subtitulo" id="contacto-titulo">Horarios y contacto</h2>
          <p className="contacto__hoy">{today}</p>

          <div className="contacto">
            <div className="contacto__bloque">
              <h3 className="contacto__rotulo">Abrimos</h3>
              <dl className="contacto__horarios">
                {OPENING_HOURS.map((row) => (
                  <div key={row.days} className="contacto__fila">
                    <dt>{row.days}</dt>
                    <dd>{row.hours}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="contacto__bloque">
              <h3 className="contacto__rotulo">Escribinos o llamanos</h3>
              <p className="contacto__ayuda">¿Buscás algo en particular o querés que te lo guardemos?</p>
              <a className="contacto__telefono" href={telHref()}><Icon name="call" />{PHONE_DISPLAY}</a>
              <a className="contacto__whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer">Escribinos por WhatsApp</a>
            </div>
            <div className="contacto__bloque">
              <h3 className="contacto__rotulo">Dónde estamos</h3>
              <ul className="contacto__lugares">
                {located.map((b) => (
                  <li key={b.id}>
                    <strong>{b.name}</strong>
                    <span>{b.address}</span>
                    <a className="contacto__llegar" href={mapsHref(b.address)} target="_blank" rel="noopener noreferrer">Cómo llegar</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          </div>
        </section>
      </main>
      {sheet && sheetProduct && <ProductSheet key={sheetProduct.id} product={sheetProduct} open={sheet.open} changed={changed} onClose={closeSheet} />}
      <nav className="barra-accion" aria-label="Accesos rápidos">
        <a className="barra-accion__lista" href="#precios">Lista de precios</a>
        <a className="barra-accion__wa" href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </nav>

      <footer className="sitio__pie">
        <div className="sitio__ancho sitio__pie-fila">
          <div className="sitio__marca">
            <AlverdeLogo className="sitio__logo" title="alverde" />
          </div>
          <p>
            Los precios pueden cambiar sin aviso. La disponibilidad es orientativa: consultá en el local
            o al <a href={telHref()}>{PHONE_DISPLAY}</a>.
          </p>
          <nav className="sitio__pie-rubros" aria-label="Rubros">
            {RUBROS.map((r) => <a key={r.slug} href={rubroPath(r)} aria-current={r.slug === rubro?.slug ? "page" : undefined}>{r.name}</a>)}
          </nav>
          <div className="sitio__pie-enlaces">
            <ThemeToggle />
            <a href={STAFF_URL}>Ingreso del personal</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

/** El buscador de la lista: el de la cabecera le pasa el cursor al enviar. */
const LIST_SEARCH_ID = "lista-busqueda";

/** Anchos de los renglones del esqueleto: desparejos, como una lista de verdad. */
const SKELETON_ROWS = [[62, 34], [48, 40], [71, 28], [55, 36]] as const;

/**
 * La forma de la lista mientras carga (o mientras reintenta sin conexión): dos rubros con sus
 * renglones en gris. Le dice al visitante que algo está llegando y dónde va a aparecer.
 */
function PriceListSkeleton() {
  return (
    <div className="precios precios--espera" aria-hidden="true">
      {[0, 1].map((group) => (
        <div key={group} className="precios__rubro">
          <span className="esqueleto esqueleto--titulo" style={{ width: group === 0 ? "38%" : "30%" }} />
          {SKELETON_ROWS.map(([name, detail], row) => (
            <div key={row} className="renglon">
              <span className="esqueleto" style={{ width: `${name}%` }} />
              <div className="renglon__linea">
                <span className="esqueleto" style={{ width: `${detail}%` }} />
                <span className="renglon__puntos" />
                <span className="esqueleto" style={{ width: "64px" }} />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Un producto en la lista: su nombre y debajo cada presentación con el precio a la derecha. Sólo si
 * tiene descripción se puede abrir: sin ella, adentro no habría nada nuevo para ver.
 */
function PriceRows({ product, changed, onOpen }: { product: PublicProduct; changed: ReadonlySet<string>; onOpen: () => void }) {
  const title = (
    <>
      <span className="renglon__nombre">{product.name}</span>
      {product.brand && <span className="renglon__marca">{product.brand}</span>}
    </>
  );
  return (
    <li className={product.photoPath ? "renglon renglon--foto" : "renglon"}>
      {product.photoPath && (
        <img className="renglon__foto" src={productPhotoUrl(env.supabaseUrl, product.photoPath)} alt="" loading="lazy" decoding="async" width={72} height={72} />
      )}
      <div className="renglon__cuerpo">
      <p className="renglon__producto">
        {product.description ? (
          <button type="button" className="renglon__abrir" aria-haspopup="dialog" onClick={onOpen}>
            {title}
            <Icon name="chevron_right" />
          </button>
        ) : title}
        <a className="renglon__pedir" href={whatsappHref(productOrderMessage(product.name, product.brand))} target="_blank" rel="noopener noreferrer"
          aria-label={`Pedir ${product.name} por WhatsApp`}>Pedir por WhatsApp</a>
      </p>
      <PresentationList product={product} changed={changed} />
      </div>
    </li>
  );
}

/** «Hoy, sábado, abrimos de 9 a 21 h», con el día de Buenos Aires. Los feriados no se conocen. */
function todayLine(): string {
  const day = new Intl.DateTimeFormat("es-AR", { weekday: "long", timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  const row = day === "domingo" ? OPENING_HOURS[1] : OPENING_HOURS[0];
  return `Hoy, ${day}, abrimos de ${row?.hours ?? ""}.`;
}
