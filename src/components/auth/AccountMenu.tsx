"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloseIcon, UserIcon } from "@/components/ui/Icons";
import { authClient } from "@/infrastructure/auth/auth-client";
import { limpiarDatosOfflineUsuario } from "@/infrastructure/offline/cola.store";

export interface CuentaVista {
  id: string;
  nombre: string;
  email: string;
  username: string | null;
  nombreCasa: string | null;
}

interface AccountMenuProps {
  cuenta: CuentaVista;
  online: boolean;
  pendientesCount: number;
}

async function purgarCachesDePaginas(): Promise<void> {
  try {
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: "CLEAR_PAGES_CACHE",
      });
    }
    if ("caches" in window) {
      const keys = await window.caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.endsWith("-pages"))
          .map((k) => window.caches.delete(k)),
      );
    }
  } catch {
    // Ignorar si Cache API no está disponible
  }
}

export function AccountMenu({
  cuenta,
  online,
  pendientesCount,
}: AccountMenuProps) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [nombreCasa, setNombreCasa] = useState(cuenta.nombreCasa ?? "");
  const [guardandoCasa, setGuardandoCasa] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [confirmarSalidaPendientes, setConfirmarSalidaPendientes] =
    useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGuardarCasa(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!online) return;
    setError(null);

    const limpia = nombreCasa.trim();
    if (limpia.length < 2 || limpia.length > 80) {
      setError("El nombre de la casa debe tener entre 2 y 80 caracteres.");
      return;
    }

    setGuardandoCasa(true);
    try {
      const res = await authClient.updateUser({
        nombreCasa: limpia,
      } as Parameters<typeof authClient.updateUser>[0]);

      if (res.error) {
        setError(res.error.message ?? "No se pudo actualizar el nombre.");
        setGuardandoCasa(false);
        return;
      }

      setGuardandoCasa(false);
      setAbierto(false);
      router.refresh();
    } catch {
      setError("Error de conexión al guardar.");
      setGuardandoCasa(false);
    }
  }

  async function ejecutarCerrarSesion() {
    setSaliendo(true);
    setError(null);
    try {
      await Promise.all([
        purgarCachesDePaginas(),
        limpiarDatosOfflineUsuario(cuenta.id),
      ]);
      await authClient.signOut();
      setAbierto(false);
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Conéctate a internet para cerrar sesión de forma segura.");
      setSaliendo(false);
    }
  }

  function handleClickSalir() {
    if (pendientesCount > 0 && !confirmarSalidaPendientes) {
      setConfirmarSalidaPendientes(true);
      return;
    }
    void ejecutarCerrarSesion();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setNombreCasa(cuenta.nombreCasa ?? "");
          setError(null);
          setConfirmarSalidaPendientes(false);
          setAbierto(true);
        }}
        aria-label="Cuenta y casa"
        title={cuenta.nombreCasa ?? cuenta.nombre}
        className="inline-flex items-center justify-center w-11 h-11 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm btn-brutal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <UserIcon className="w-5 h-5" />
      </button>

      {abierto ? (
        <div
          className="fixed inset-0 z-40 bg-ink/60 flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-modal-title"
        >
          <div className="w-full max-w-md bg-surface border-2 border-ink rounded-sm p-4 shadow-[4px_4px_0_0_var(--color-ink)]">
            <div className="flex items-center justify-between gap-2 border-b-2 border-ink pb-2 mb-3">
              <h2
                id="account-modal-title"
                className="font-display text-xl font-semibold text-on-surface"
              >
                Tu cuenta
              </h2>
              <button
                type="button"
                disabled={saliendo || guardandoCasa}
                onClick={() => setAbierto(false)}
                aria-label="Cerrar"
                className="inline-flex items-center justify-center w-11 h-11 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm btn-brutal focus-visible:outline-2 focus-visible:outline-ink"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-surface-container-low border border-ink rounded-xs px-3 py-2 mb-3">
              <p className="text-[15px] font-semibold text-on-surface truncate">
                {cuenta.nombre}
              </p>
              <p className="font-mono text-xs text-on-surface-variant truncate">
                {cuenta.username ? `@${cuenta.username} · ` : ""}
                {cuenta.email}
              </p>
            </div>

            <form onSubmit={handleGuardarCasa} className="flex flex-col gap-2 mb-4">
              <label className="flex flex-col gap-1">
                <span className="text-[14px] font-semibold text-on-surface">
                  Nombre de la casa
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    disabled={!online || guardandoCasa}
                    maxLength={80}
                    value={nombreCasa}
                    onChange={(e) => setNombreCasa(e.target.value)}
                    className="flex-1 min-h-11 px-3 py-2 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm text-[15px] focus:border-primary focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={
                      !online ||
                      guardandoCasa ||
                      nombreCasa.trim() === (cuenta.nombreCasa ?? "")
                    }
                    className="shrink-0 min-h-11 px-3.5 py-2 bg-primary text-on-primary border-2 border-ink rounded-sm btn-brutal text-[14px] font-semibold disabled:opacity-50"
                  >
                    {guardandoCasa ? "..." : "Guardar"}
                  </button>
                </div>
              </label>
            </form>

            {error ? (
              <p
                role="alert"
                className="mb-3 px-3 py-2 bg-error-container text-on-error-container border border-ink rounded-xs text-[13px] font-medium"
              >
                {error}
              </p>
            ) : null}

            {confirmarSalidaPendientes ? (
              <div className="p-3 mb-3 bg-warning-container text-on-warning-container border border-ink rounded-xs text-[13px]">
                Tienes <strong>{pendientesCount}</strong>{" "}
                {pendientesCount === 1
                  ? "cambio offline sin sincronizar"
                  : "cambios offline sin sincronizar"}
                . Si cierras sesión ahora, se descartarán de este dispositivo.
              </div>
            ) : null}

            <button
              type="button"
              disabled={!online || saliendo}
              title={!online ? "Requiere conexión para cerrar sesión" : undefined}
              onClick={handleClickSalir}
              className="w-full min-h-11 px-4 py-2.5 bg-error-container text-on-error-container border-2 border-ink rounded-sm btn-brutal text-[15px] font-semibold disabled:opacity-50"
            >
              {saliendo
                ? "Cerrando sesión..."
                : confirmarSalidaPendientes
                  ? "Salir y descartar pendientes"
                  : "Cerrar sesión"}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
