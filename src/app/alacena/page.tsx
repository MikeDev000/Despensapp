import { Suspense } from "react";
import {
  type FiltroAlacena,
  PantryView,
} from "@/components/alacena/PantryView";
import { getAlacenaDelUsuarioAutenticado } from "@/infrastructure/services/alacena.service";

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
  const params = await searchParams;
  const filtroRaw = Array.isArray(params.filtro)
    ? params.filtro[0]
    : params.filtro;
  const nextPath = filtroRaw
    ? `/alacena?filtro=${encodeURIComponent(filtroRaw)}`
    : "/alacena";

  const data = await getAlacenaDelUsuarioAutenticado(nextPath);
  const filtroInicial = parseFiltro(params.filtro);

  return (
    <PantryView
      cuenta={data.sesion}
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
