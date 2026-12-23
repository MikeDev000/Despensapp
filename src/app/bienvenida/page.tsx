import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BienvenidaForm } from "@/components/auth/BienvenidaForm";
import { sanitizarRutaNext } from "@/core/auth/rutas";
import { requireSesion } from "@/infrastructure/auth/session";

async function BienvenidaContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const nextPath = sanitizarRutaNext(params.next);
  const usuario = await requireSesion({
    nextPath,
    permitirSinCasa: true,
  });

  if (usuario.nombreCasa) {
    redirect(nextPath);
  }

  return (
    <BienvenidaForm nombreUsuario={usuario.nombre} nextPath={nextPath} />
  );
}

export default function BienvenidaPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full max-w-md mx-auto flex flex-col justify-center bg-surface border-x border-outline-variant px-4 py-8">
          <div className="h-56 w-full bg-surface-container-low border-2 border-ink rounded-sm" />
        </div>
      }
    >
      <BienvenidaContent searchParams={searchParams} />
    </Suspense>
  );
}
