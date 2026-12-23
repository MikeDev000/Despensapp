"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/infrastructure/auth/auth-client";

interface BienvenidaFormProps {
  nombreUsuario: string;
  nextPath: string;
}

export function BienvenidaForm({
  nombreUsuario,
  nextPath,
}: BienvenidaFormProps) {
  const router = useRouter();
  const [nombreCasa, setNombreCasa] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const limpia = nombreCasa.trim();
    if (limpia.length < 2 || limpia.length > 80) {
      setError("Escribe el nombre de tu casa (2 a 80 caracteres).");
      return;
    }

    setCargando(true);
    try {
      const res = await authClient.updateUser({
        nombreCasa: limpia,
      } as Parameters<typeof authClient.updateUser>[0]);

      if (res.error) {
        setError(res.error.message ?? "No se pudo guardar el nombre de la casa.");
        setCargando(false);
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Error de conexión al guardar.");
      setCargando(false);
    }
  }

  return (
    <div className="min-h-screen w-full max-w-md mx-auto flex flex-col justify-center bg-surface border-x border-outline-variant px-4 py-8">
      <div className="bg-surface-container-lowest border-2 border-ink rounded-sm p-5 shadow-brutal">
        <span className="font-mono text-xs font-semibold tracking-wider text-primary">
          PASO ÚNICO
        </span>
        <h1 className="font-display text-2xl font-bold text-on-surface mt-0.5 mb-1">
          Hola, {nombreUsuario}
        </h1>
        <p className="text-[14px] text-on-surface-variant mb-4">
          Ponle nombre a tu casa o despensa para identificarla fácilmente.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[15px] font-semibold text-on-surface">
              Nombre de la casa
            </span>
            <input
              type="text"
              required
              autoFocus
              maxLength={80}
              value={nombreCasa}
              onChange={(e) => setNombreCasa(e.target.value)}
              placeholder="Ej. Casa Familia Correa"
              className="w-full min-h-11 px-3 py-2 bg-surface text-on-surface border-2 border-ink rounded-sm text-[15px] focus:border-primary focus:outline-none"
            />
          </label>

          {error ? (
            <p
              role="alert"
              className="px-3 py-2 bg-error-container text-on-error-container border border-ink rounded-xs text-[13px] font-medium"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={cargando}
            className="w-full min-h-12 px-4 py-3 bg-primary text-on-primary border-2 border-ink rounded-sm btn-brutal text-[15px] font-semibold disabled:opacity-60"
          >
            {cargando ? "Guardando..." : "Entrar a Mi Despensa"}
          </button>
        </form>
      </div>
    </div>
  );
}
