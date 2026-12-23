import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginView } from "@/components/auth/LoginView";
import { sanitizarRutaNext } from "@/core/auth/rutas";
import { isGoogleAuthConfigured } from "@/infrastructure/auth/auth";
import { getSesionOpcional } from "@/infrastructure/auth/session";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const [params, usuario] = await Promise.all([
    searchParams,
    getSesionOpcional(),
  ]);
  const nextPath = sanitizarRutaNext(params.next);

  if (usuario) {
    if (!usuario.nombreCasa) {
      redirect(`/bienvenida?next=${encodeURIComponent(nextPath)}`);
    }
    redirect(nextPath);
  }

  return (
    <LoginView
      nextPath={nextPath}
      googleEnabled={isGoogleAuthConfigured()}
    />
  );
}

function LoginSkeleton() {
  return (
    <div className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-surface border-x border-outline-variant px-4 py-4">
      <div className="h-7 w-40 bg-surface-container-high rounded-xs mb-2" />
      <div className="h-4 w-56 bg-surface-container rounded-xs mb-6" />
      <div className="h-32 w-full bg-surface-container-low border-2 border-ink rounded-sm mb-4" />
      <div className="h-64 w-full bg-surface-container-low border-2 border-ink rounded-sm" />
    </div>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
