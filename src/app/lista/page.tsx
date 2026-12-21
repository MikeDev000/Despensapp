import { cacheTag } from "next/cache";
import { Suspense } from "react";
import { ShoppingListView } from "@/components/lista/ShoppingListView";
import { OfflineSafeLink } from "@/components/pwa/OfflineSafeLink";
import { ArrowBackIcon, CheckCircleIcon } from "@/components/ui/Icons";
import { CACHE_TAGS } from "@/infrastructure/cache/tags";
import { listarArticulosActivos } from "@/infrastructure/repositories/articulo.repo";
import { obtenerListaBorradorRepo } from "@/infrastructure/repositories/lista.repo";
import { getUsuarioActual } from "@/infrastructure/repositories/usuario.repo";

async function getListaData() {
  "use cache";
  cacheTag(CACHE_TAGS.lista, CACHE_TAGS.alacena, CACHE_TAGS.usuario);

  const usuario = await getUsuarioActual();
  const [lista, articulos] = await Promise.all([
    obtenerListaBorradorRepo(usuario.id),
    listarArticulosActivos(usuario.id),
  ]);

  return { lista, articulos };
}

interface ListaSearchParams {
  finalizada?: string | string[];
  restock?: string | string[];
}

async function ListaContent({
  searchParams,
}: {
  searchParams: Promise<ListaSearchParams>;
}) {
  const [params, { lista, articulos }] = await Promise.all([
    searchParams,
    getListaData(),
  ]);

  if (!lista) {
    const esFinalizada = params.finalizada === "1";
    const restockRaw = Array.isArray(params.restock)
      ? params.restock[0]
      : params.restock;
    const restockCount = Math.max(0, Number.parseInt(restockRaw ?? "0", 10) || 0);

    if (esFinalizada) {
      return (
        <div className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-surface border-x border-outline-variant px-4 py-8 justify-center">
          <div className="border-2 border-ink rounded-sm bg-secondary-container text-on-secondary-container p-6 text-center shadow-brutal">
            <CheckCircleIcon className="w-10 h-10 mx-auto mb-3" />
            <h1 className="font-display text-2xl font-bold mb-1">
              Compra finalizada
            </h1>
            <p className="text-[15px] mb-5">
              {restockCount > 0
                ? `${restockCount} ${restockCount === 1 ? "artículo regresó" : "artículos regresaron"} a tu alacena.`
                : "La lista se cerró sin artículos marcados en carrito."}
            </p>
            <OfflineSafeLink
              href="/alacena"
              className="inline-flex items-center justify-center min-h-12 px-5 py-2.5 bg-primary text-on-primary border-2 border-ink rounded-sm btn-brutal text-[15px] font-semibold"
            >
              Volver a Mi Despensa
            </OfflineSafeLink>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-surface border-x border-outline-variant">
        <header className="sticky top-0 z-20 bg-surface border-b-2 border-ink px-4 pt-4 pb-3">
          <div className="flex items-center gap-2">
            <OfflineSafeLink
              href="/alacena"
              aria-label="Volver a Mi Despensa"
              className="inline-flex items-center justify-center w-11 h-11 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm btn-brutal hover:bg-surface-container-low"
            >
              <ArrowBackIcon className="w-5 h-5" />
            </OfflineSafeLink>
            <div>
              <h1 className="font-display text-2xl leading-7 font-bold tracking-tight text-on-surface">
                Lista de Compras
              </h1>
              <p className="text-[13px] leading-[18px] text-on-surface-variant">
                Sin lista activa en curso
              </p>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-8 flex items-center justify-center">
          <div className="w-full border-2 border-ink rounded-sm bg-surface-container-low p-6 text-center shadow-brutal">
            <h2 className="font-display text-xl font-semibold text-on-surface mb-1">
              No hay una lista activa
            </h2>
            <p className="text-[14px] text-on-surface-variant mb-5">
              Ve a tu alacena, marca lo que se acabó y pulsa &ldquo;Ir de
              compras&rdquo; para generar tu lista optimizada.
            </p>
            <OfflineSafeLink
              href="/alacena"
              className="inline-flex items-center justify-center min-h-12 px-5 py-2.5 bg-primary text-on-primary border-2 border-ink rounded-sm btn-brutal text-[15px] font-semibold"
            >
              Ir a Mi Despensa
            </OfflineSafeLink>
          </div>
        </main>
      </div>
    );
  }

  return <ShoppingListView lista={lista} articulosAlacena={articulos} />;
}

function ListaSkeleton() {
  return (
    <div className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-surface border-x border-outline-variant px-4 py-4">
      <div className="h-7 w-44 bg-surface-container-high rounded-xs mb-2" />
      <div className="h-4 w-52 bg-surface-container rounded-xs mb-4" />
      <div className="h-28 w-full bg-surface-container-low border-2 border-ink rounded-sm mb-4" />
      <div className="flex flex-col gap-2">
        <div className="h-16 w-full bg-surface-container-low border-2 border-ink rounded-sm" />
        <div className="h-16 w-full bg-surface-container-low border-2 border-ink rounded-sm" />
      </div>
    </div>
  );
}

export default function ListaPage({
  searchParams,
}: {
  searchParams: Promise<ListaSearchParams>;
}) {
  return (
    <Suspense fallback={<ListaSkeleton />}>
      <ListaContent searchParams={searchParams} />
    </Suspense>
  );
}
