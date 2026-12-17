import { cacheTag } from "next/cache";
import { Suspense } from "react";
import {
  type FiltroAlacena,
  PantryView,
} from "@/components/alacena/PantryView";
import { CACHE_TAGS } from "@/infrastructure/cache/tags";
import { listarArticulosActivos } from "@/infrastructure/repositories/articulo.repo";
import { getUsuarioActual } from "@/infrastructure/repositories/usuario.repo";

async function getAlacenaData() {
  "use cache";
  cacheTag(CACHE_TAGS.alacena, CACHE_TAGS.usuario);

  const usuario = await getUsuarioActual();
  const articulos = await listarArticulosActivos(usuario.id);

  return {
    articulos,
    presupuestoLimiteCentavos: usuario.presupuestoLimiteCentavos,
  };
}

function parseFiltro(value: string | string[] | undefined): FiltroAlacena {
  if (value === "all" || value === "in" || value === "out") {
    return value;
  }
  return "out";
}

async function AlacenaContent({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string | string[] }>;
}) {
  const [params, data] = await Promise.all([searchParams, getAlacenaData()]);
  const filtroInicial = parseFiltro(params.filtro);

  return (
    <PantryView
      articulos={data.articulos}
      presupuestoLimiteCentavos={data.presupuestoLimiteCentavos}
      filtroInicial={filtroInicial}
    />
  );
}

function AlacenaSkeleton() {
  return (
    <div className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-surface border-x border-outline-variant px-4 py-4">
      <div className="h-7 w-36 bg-surface-container-high rounded-xs mb-2" />
      <div className="h-4 w-52 bg-surface-container rounded-xs mb-4" />
      <div className="h-16 w-full bg-surface-container-low border-2 border-ink rounded-sm mb-3" />
      <div className="flex flex-col gap-2">
        <div className="h-16 w-full bg-surface-container-low border-2 border-ink rounded-sm" />
        <div className="h-16 w-full bg-surface-container-low border-2 border-ink rounded-sm" />
        <div className="h-16 w-full bg-surface-container-low border-2 border-ink rounded-sm" />
      </div>
    </div>
  );
}

export default function AlacenaPage({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<AlacenaSkeleton />}>
      <AlacenaContent searchParams={searchParams} />
    </Suspense>
  );
}
