import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sanitizarRutaNext } from "@/core/auth/rutas";
import { auth } from "@/infrastructure/auth/auth";

export interface SesionUsuario {
  id: string;
  nombre: string;
  email: string;
  username: string | null;
  nombreCasa: string | null;
}

export async function getSesionOpcional(): Promise<SesionUsuario | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return null;
  }

  const rawUser = session.user as {
    id: string;
    name: string;
    email: string;
    username?: string | null;
    nombreCasa?: string | null;
  };

  const nombreCasa =
    typeof rawUser.nombreCasa === "string" && rawUser.nombreCasa.trim().length > 0
      ? rawUser.nombreCasa.trim()
      : null;

  return {
    id: rawUser.id,
    nombre: rawUser.name,
    email: rawUser.email,
    username: rawUser.username ?? null,
    nombreCasa,
  };
}

export async function requireSesion(options?: {
  nextPath?: string;
  permitirSinCasa?: boolean;
}): Promise<SesionUsuario> {
  const destino = sanitizarRutaNext(options?.nextPath);
  const usuario = await getSesionOpcional();

  if (!usuario) {
    redirect(`/login?next=${encodeURIComponent(destino)}`);
  }

  if (!options?.permitirSinCasa && !usuario.nombreCasa) {
    redirect(`/bienvenida?next=${encodeURIComponent(destino)}`);
  }

  return usuario;
}

export type ActionSesionResult =
  | { ok: true; usuario: SesionUsuario }
  | { ok: false; error: string; code: "UNAUTHORIZED" };

export async function requireSesionAction(options?: {
  permitirSinCasa?: boolean;
}): Promise<ActionSesionResult> {
  const usuario = await getSesionOpcional();

  if (!usuario) {
    return {
      ok: false,
      error: "Tu sesión expiró. Inicia sesión para continuar.",
      code: "UNAUTHORIZED",
    };
  }

  if (!options?.permitirSinCasa && !usuario.nombreCasa) {
    return {
      ok: false,
      error: "Configura primero el nombre de tu casa.",
      code: "UNAUTHORIZED",
    };
  }

  return { ok: true, usuario };
}
