"use client";

import { useState, useTransition } from "react";
import {
  crearArticulo,
  editarArticulo,
  eliminarArticulo,
} from "@/app/alacena/actions";
import { CloseIcon } from "@/components/ui/Icons";
import { PRIORIDAD_LABEL } from "@/components/ui/PriorityBadge";
import type { Articulo, Prioridad } from "@/core/domain/types";
import { fromCentavos } from "@/core/money/centavos";

interface ItemFormDialogProps {
  articulo: Articulo | null;
  onClose: () => void;
}

export function ItemFormDialog({ articulo, onClose }: ItemFormDialogProps) {
  const esEdicion = articulo !== null;

  const [nombre, setNombre] = useState(articulo?.nombre ?? "");
  const [cantidad, setCantidad] = useState(
    String(articulo?.cantidadCompra ?? 1),
  );
  const [presentacion, setPresentacion] = useState(
    articulo?.presentacion ?? "",
  );
  const [precio, setPrecio] = useState(
    articulo?.precioUnitarioCentavos !== null &&
      articulo?.precioUnitarioCentavos !== undefined
      ? String(fromCentavos(articulo.precioUnitarioCentavos))
      : "",
  );
  const [prioridad, setPrioridad] = useState<Prioridad>(
    articulo?.prioridad ?? 1,
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const cantidadNum = Number(cantidad);
    if (!Number.isInteger(cantidadNum) || cantidadNum < 1) {
      setError("La cantidad debe ser un número entero mayor a 0.");
      return;
    }

    startTransition(async () => {
      const payload = {
        nombre,
        prioridad,
        cantidadCompra: cantidadNum,
        presentacion: presentacion.trim() || null,
        precioUnitario: precio.trim() === "" ? null : precio.trim(),
      };

      const result = esEdicion
        ? await editarArticulo(articulo.id, payload)
        : await crearArticulo(payload);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      onClose();
    });
  }

  function handleDelete() {
    if (!articulo) return;
    setError(null);

    startTransition(async () => {
      const result = await eliminarArticulo(articulo.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
    });
  }

  return (
    <div
      className="fixed inset-0 z-40 bg-ink/60 flex items-end sm:items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-modal-title"
    >
      <div className="w-full max-w-md bg-surface border-2 border-ink rounded-sm p-4 shadow-[4px_4px_0_0_var(--color-ink)]">
        <div className="flex items-center justify-between gap-2 border-b-2 border-ink pb-2 mb-3">
          <h2
            id="item-modal-title"
            className="font-display text-xl font-semibold text-on-surface"
          >
            {esEdicion ? "Editar artículo" : "Nuevo artículo"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="inline-flex items-center justify-center w-11 h-11 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm focus-visible:outline-2 focus-visible:outline-ink"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[15px] font-semibold text-on-surface">
              Nombre del artículo
            </span>
            <input
              type="text"
              required
              maxLength={120}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Huevo blanco San Juan"
              className="w-full min-h-11 px-3 py-2 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm text-[15px] focus:border-primary focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[15px] font-semibold text-on-surface">
                Cantidad
              </span>
              <input
                type="number"
                required
                min={1}
                max={999}
                step={1}
                inputMode="numeric"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                className="w-full min-h-11 px-3 py-2 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm font-mono text-[15px] tabular-nums focus:border-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[15px] font-semibold text-on-surface">
                Presentación
              </span>
              <input
                type="text"
                maxLength={40}
                value={presentacion}
                onChange={(e) => setPresentacion(e.target.value)}
                placeholder="Ej. 1 L, 1 kg"
                className="w-full min-h-11 px-3 py-2 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm text-[15px] focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[15px] font-semibold text-on-surface">
              Precio unitario est. (MXN)
            </span>
            <input
              type="number"
              min={0}
              step="0.50"
              inputMode="decimal"
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              placeholder="Opcional"
              className="w-full min-h-11 px-3 py-2 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm font-mono text-[15px] tabular-nums focus:border-primary focus:outline-none"
            />
          </label>

          <fieldset className="flex flex-col gap-1.5">
            <legend className="text-[15px] font-semibold text-on-surface mb-1">
              Prioridad
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 3] as const).map((p) => {
                const activo = prioridad === p;
                return (
                  <label
                    key={p}
                    className={`flex flex-col items-center justify-center min-h-11 px-2 py-1.5 border-2 border-ink rounded-sm cursor-pointer text-center transition-colors ${
                      activo
                        ? "bg-ink text-surface"
                        : "bg-surface-container-lowest text-on-surface"
                    }`}
                  >
                    <input
                      type="radio"
                      name="prioridad"
                      value={p}
                      checked={activo}
                      onChange={() => setPrioridad(p)}
                      className="sr-only"
                    />
                    <span className="font-mono text-xs font-semibold">
                      P{p}
                    </span>
                    <span className="text-xs leading-tight">
                      {PRIORIDAD_LABEL[p]}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {error ? (
            <p
              role="alert"
              className="px-3 py-2 bg-error-container text-on-error-container border border-ink rounded-xs text-[13px] font-medium"
            >
              {error}
            </p>
          ) : null}

          <div className="flex items-center gap-2 pt-1">
            {esEdicion ? (
              <button
                type="button"
                disabled={isPending}
                onClick={handleDelete}
                className="min-h-12 px-4 py-2.5 bg-error-container text-on-error-container border-2 border-ink rounded-sm font-semibold text-[15px] disabled:opacity-60"
              >
                Eliminar
              </button>
            ) : null}

            <button
              type="submit"
              disabled={isPending}
              className="flex-1 min-h-12 px-4 py-2.5 bg-primary text-on-primary border-2 border-ink rounded-sm shadow-brutal font-semibold text-[15px] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-60"
            >
              {isPending ? "Guardando..." : "Guardar artículo"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
