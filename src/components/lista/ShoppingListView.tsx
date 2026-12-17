"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import {
  agregarItemALista,
  finalizarCompra,
  quitarItemDeLista,
  regenerarListaCompras,
  toggleCompradoItem,
} from "@/app/lista/actions";
import {
  ArrowBackIcon,
  CheckCircleIcon,
  CheckIcon,
  PlusIcon,
  RefreshIcon,
  WarningIcon,
} from "@/components/ui/Icons";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import type {
  Articulo,
  DetalleListaItem,
  ListaComprasDetalle,
  Prioridad,
} from "@/core/domain/types";
import { calcularCostoItemCentavos } from "@/core/engine/generarListaCompras";
import { formatMXN } from "@/core/money/centavos";

interface ShoppingListViewProps {
  lista: ListaComprasDetalle;
  articulosAlacena: Articulo[];
}

export function ShoppingListView({
  lista,
  articulosAlacena,
}: ShoppingListViewProps) {
  const [modoAjustar, setModoAjustar] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [confirmandoCero, setConfirmandoCero] = useState(false);
  const [compraFinalizada, setCompraFinalizada] = useState<{
    restockCount: number;
  } | null>(null);

  const [, startToggleTransition] = useTransition();
  const [isMutating, startMutateTransition] = useTransition();
  const [isFinishing, startFinishTransition] = useTransition();

  const [optimisticDetalles, applyOptimisticComprado] = useOptimistic(
    lista.detalles,
    (
      state: DetalleListaItem[],
      update: { id: string; compradoFinal: boolean },
    ): DetalleListaItem[] =>
      state.map((item) =>
        item.id === update.id
          ? { ...item, compradoFinal: update.compradoFinal }
          : item,
      ),
  );

  const totalItems = optimisticDetalles.length;
  const enCarrito = optimisticDetalles.filter((d) => d.compradoFinal);
  const enCarritoCount = enCarrito.length;
  const enCarritoCentavos = enCarrito.reduce(
    (acc, item) => acc + item.costoItemCentavos,
    0,
  );

  const presupuesto = lista.presupuestoSnapshotCentavos;
  const estimado = lista.totalEstimadoCentavos;
  const porcentajeBarra =
    presupuesto > 0
      ? Math.min(100, Math.round((estimado / presupuesto) * 100))
      : estimado > 0
        ? 100
        : 0;
  const diferenciaCentavos = Math.abs(estimado - presupuesto);

  const idsEnLista = new Set(lista.detalles.map((d) => d.articuloId));
  const disponiblesParaAgregar = articulosAlacena
    .filter((a) => !idsEnLista.has(a.id))
    .sort((a, b) => {
      // Primero los agotados (descartados por presupuesto), luego los que tienen stock
      if (a.enStock !== b.enStock) return a.enStock ? 1 : -1;
      if (a.prioridad !== b.prioridad) return a.prioridad - b.prioridad;
      return a.nombre.localeCompare(b.nombre, "es");
    });

  const grupos: { prioridad: Prioridad; items: DetalleListaItem[] }[] = (
    [1, 2, 3] as const
  )
    .map((prioridad) => ({
      prioridad,
      items: optimisticDetalles.filter((d) => d.prioridad === prioridad),
    }))
    .filter((g) => g.items.length > 0);

  function handleToggleComprado(item: DetalleListaItem) {
    setFeedbackError(null);
    const next = !item.compradoFinal;

    startToggleTransition(async () => {
      applyOptimisticComprado({ id: item.id, compradoFinal: next });
      const res = await toggleCompradoItem(lista.id, item.id, next);
      if (!res.ok) {
        setFeedbackError(res.error);
      }
    });
  }

  function handleQuitar(detalleId: string) {
    setFeedbackError(null);
    startMutateTransition(async () => {
      const res = await quitarItemDeLista(lista.id, detalleId);
      if (!res.ok) {
        setFeedbackError(res.error);
      }
    });
  }

  function handleAgregar(articuloId: string) {
    setFeedbackError(null);
    startMutateTransition(async () => {
      const res = await agregarItemALista(lista.id, articuloId);
      if (!res.ok) {
        setFeedbackError(res.error);
      }
    });
  }

  function handleRegenerar() {
    setFeedbackError(null);
    startMutateTransition(async () => {
      const res = await regenerarListaCompras();
      if (!res.ok) {
        setFeedbackError(res.error);
      }
    });
  }

  function ejecutarFinalizarCompra() {
    setFeedbackError(null);
    setConfirmandoCero(false);

    startFinishTransition(async () => {
      const res = await finalizarCompra(lista.id);
      if (!res.ok) {
        setFeedbackError(res.error);
        return;
      }
      setCompraFinalizada({ restockCount: res.data.restockCount });
    });
  }

  function handleClickFinalizar() {
    if (enCarritoCount === 0) {
      setConfirmandoCero(true);
      return;
    }
    ejecutarFinalizarCompra();
  }

  if (compraFinalizada) {
    return (
      <div className="min-h-screen max-w-md mx-auto flex flex-col bg-surface border-x border-outline-variant px-4 py-8 justify-center">
        <div className="border-2 border-ink rounded-sm bg-secondary-container text-on-secondary-container p-6 text-center shadow-brutal">
          <CheckCircleIcon className="w-10 h-10 mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold mb-1">
            Compra finalizada
          </h1>
          <p className="text-[15px] mb-5">
            {compraFinalizada.restockCount > 0
              ? `${compraFinalizada.restockCount} ${compraFinalizada.restockCount === 1 ? "artículo regresó" : "artículos regresaron"} a tu alacena.`
              : "La lista se cerró sin artículos marcados en carrito."}
          </p>
          <Link
            href="/alacena"
            className="inline-flex items-center justify-center min-h-12 px-5 py-2.5 bg-primary text-on-primary border-2 border-ink rounded-sm shadow-brutal text-[15px] font-semibold active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            Volver a Mi Alacena
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen max-w-md mx-auto flex flex-col bg-surface border-x border-outline-variant">
      {/* Contextual Header */}
      <header className="sticky top-0 z-20 bg-surface border-b-2 border-ink px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Link
              href="/alacena"
              aria-label="Volver a Mi Alacena"
              className="inline-flex items-center justify-center w-11 h-11 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-ink"
            >
              <ArrowBackIcon className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-display text-2xl leading-7 font-bold tracking-tight text-on-surface">
                Lista de Compras
              </h1>
              <p className="text-[13px] leading-[18px] text-on-surface-variant">
                Ordenada por prioridad de hogar
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-pressed={modoAjustar}
            onClick={() => setModoAjustar((prev) => !prev)}
            className={`min-h-11 px-3 py-2 border-2 border-ink rounded-sm font-mono text-xs font-semibold transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-ink ${
              modoAjustar
                ? "bg-ink text-surface"
                : "bg-surface-container-lowest text-on-surface"
            }`}
          >
            {modoAjustar ? "Listo" : "Ajustar"}
          </button>
        </div>

        {/* Budget vs Estimated Summary Card */}
        <section
          aria-label="Resumen de presupuesto"
          className="bg-surface-container-lowest border-2 border-ink rounded-sm p-3"
        >
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <div>
              <span className="block font-mono text-xs font-semibold tracking-wider text-on-surface-variant">
                ESTIMADO
              </span>
              <span className="font-mono text-[22px] leading-[26px] font-bold text-on-surface tabular-nums">
                {formatMXN(estimado, { conSufijo: true })}
              </span>
            </div>
            <div className="text-right">
              <span className="block font-mono text-xs font-semibold tracking-wider text-on-surface-variant">
                PRESUPUESTO
              </span>
              <span className="font-mono text-[15px] font-semibold text-on-surface tabular-nums">
                {formatMXN(presupuesto, { conSufijo: true })}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-3 bg-surface-container border border-ink rounded-xs overflow-hidden mb-2">
            <div
              className={`h-full transition-all duration-100 ${
                lista.presupuestoExcedido ? "bg-error" : "bg-primary"
              }`}
              style={{ width: `${porcentajeBarra}%` }}
            />
          </div>

          {/* Budget Status */}
          {lista.presupuestoExcedido ? (
            <div
              role="status"
              className="flex items-start gap-2 px-2.5 py-2 bg-error-container text-on-error-container border border-ink rounded-xs"
            >
              <WarningIcon className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-[13px] leading-[18px]">
                Presupuesto excedido por{" "}
                <strong className="font-mono tabular-nums">
                  {formatMXN(diferenciaCentavos, { conSufijo: true })}
                </strong>
                . Toca &ldquo;Ajustar&rdquo; si deseas posponer artículos.
              </p>
            </div>
          ) : (
            <p className="text-[13px] text-on-surface-variant">
              Dentro del presupuesto. Margen disponible:{" "}
              <span className="font-mono font-semibold text-primary tabular-nums">
                {formatMXN(diferenciaCentavos, { conSufijo: true })}
              </span>
            </p>
          )}
        </section>
      </header>

      {/* Main Shopping Checklist */}
      <main className="flex-1 px-4 py-4 pb-32">
        {feedbackError ? (
          <p
            role="alert"
            className="mb-3 px-3 py-2 bg-error-container text-on-error-container border-2 border-ink rounded-sm text-[13px] font-medium"
          >
            {feedbackError}
          </p>
        ) : null}

        {modoAjustar ? (
          <div className="mb-4 p-3 bg-surface-container-low border-2 border-ink rounded-sm flex items-center justify-between gap-2">
            <span className="text-[13px] text-on-surface-variant">
              Quita o agrega artículos, o vuelve a calcular desde la alacena.
            </span>
            <button
              type="button"
              disabled={isMutating}
              onClick={handleRegenerar}
              className="shrink-0 inline-flex items-center gap-1.5 min-h-11 px-3 py-2 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm font-mono text-xs font-semibold disabled:opacity-60"
            >
              <RefreshIcon className="w-4 h-4" />
              Regenerar
            </button>
          </div>
        ) : null}

        {grupos.length === 0 ? (
          <div className="border-2 border-ink rounded-sm bg-surface-container-low p-6 text-center">
            <p className="text-base font-semibold text-on-surface mb-1">
              Lista sin artículos
            </p>
            <p className="text-[13px] text-on-surface-variant">
              Toca &ldquo;Ajustar&rdquo; para agregar artículos o vuelve a tu
              alacena para marcar faltantes.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {grupos.map((grupo) => (
              <section key={grupo.prioridad} aria-label={`Prioridad ${grupo.prioridad}`}>
                <div className="flex items-center justify-between border-b-2 border-ink pb-1.5 mb-2">
                  <div className="flex items-center gap-2">
                    <PriorityBadge prioridad={grupo.prioridad} conTexto />
                  </div>
                  <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                    {grupo.items.length}{" "}
                    {grupo.items.length === 1 ? "art." : "arts."}
                  </span>
                </div>

                <ul className="flex flex-col gap-2">
                  {grupo.items.map((item) => {
                    const detalleCantidad = item.presentacion
                      ? `${item.cantidadComprada} × ${item.presentacion}`
                      : `${item.cantidadComprada} ${item.cantidadComprada === 1 ? "pza" : "pzas"}`;

                    return (
                      <li
                        key={item.id}
                        className={`bg-surface-container-lowest border-2 border-ink rounded-sm px-3 py-2.5 flex items-center justify-between gap-3 ${
                          item.compradoFinal && !modoAjustar ? "opacity-65" : ""
                        }`}
                      >
                        {modoAjustar ? (
                          <>
                            <div className="min-w-0 flex-1">
                              <p className="text-[15px] font-semibold text-on-surface truncate">
                                {item.nombre}
                              </p>
                              <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                                {detalleCantidad} ·{" "}
                                {item.costoItemCentavos === 0
                                  ? "Sin precio"
                                  : formatMXN(item.costoItemCentavos)}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() => handleQuitar(item.id)}
                              className="shrink-0 min-h-11 px-3 py-2 bg-error-container text-on-error-container border-2 border-ink rounded-sm font-mono text-xs font-semibold disabled:opacity-60"
                            >
                              Quitar
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={item.compradoFinal}
                            onClick={() => handleToggleComprado(item)}
                            className="w-full min-h-11 flex items-center justify-between gap-3 text-left focus-visible:outline-2 focus-visible:outline-ink rounded-xs"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <span
                                className={`w-6 h-6 shrink-0 inline-flex items-center justify-center border-2 border-ink rounded-xs transition-colors ${
                                  item.compradoFinal
                                    ? "bg-primary text-on-primary"
                                    : "bg-surface-container-lowest"
                                }`}
                              >
                                {item.compradoFinal ? (
                                  <CheckIcon className="w-4 h-4" />
                                ) : null}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-[15px] font-semibold text-on-surface truncate ${
                                    item.compradoFinal ? "line-through" : ""
                                  }`}
                                >
                                  {item.nombre}
                                </p>
                                <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                                  {detalleCantidad}
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 font-mono text-[15px] font-semibold text-on-surface tabular-nums">
                              {item.costoItemCentavos === 0
                                ? "Sin precio"
                                : formatMXN(item.costoItemCentavos)}
                            </span>
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}

        {/* Artículos disponibles para agregar en modo Ajustar */}
        {modoAjustar && disponiblesParaAgregar.length > 0 ? (
          <section
            aria-label="Agregar artículos a la lista"
            className="mt-6 pt-4 border-t-2 border-ink"
          >
            <h2 className="font-display text-lg font-semibold text-on-surface mb-2">
              Disponibles para agregar
            </h2>
            <ul className="flex flex-col gap-2">
              {disponiblesParaAgregar.map((art) => {
                const costo = calcularCostoItemCentavos(
                  art.precioUnitarioCentavos,
                  art.cantidadCompra,
                );
                return (
                  <li
                    key={art.id}
                    className="bg-surface-container-low border-2 border-ink rounded-sm px-3 py-2 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <PriorityBadge prioridad={art.prioridad} />
                        <span className="text-[15px] font-semibold text-on-surface truncate">
                          {art.nombre}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                        {art.enStock ? "En alacena" : "Agotado"} ·{" "}
                        {art.precioUnitarioCentavos === null
                          ? "Sin precio"
                          : formatMXN(costo)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => handleAgregar(art.id)}
                      className="shrink-0 inline-flex items-center gap-1 min-h-11 px-3 py-2 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm font-mono text-xs font-semibold disabled:opacity-60"
                    >
                      <PlusIcon className="w-3.5 h-3.5" />
                      Agregar
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </main>

      {/* Sticky Bottom Action Dock */}
      <footer className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-20 bg-surface border-t-2 border-ink px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="font-mono text-xs font-semibold text-on-surface-variant tabular-nums">
            {enCarritoCount} de {totalItems} en carrito
          </span>
          <span className="font-mono text-xs font-semibold text-on-surface tabular-nums">
            En carrito: {formatMXN(enCarritoCentavos)}
          </span>
        </div>
        <button
          type="button"
          disabled={isFinishing}
          onClick={handleClickFinalizar}
          className="w-full inline-flex items-center justify-center min-h-12 px-5 py-3 bg-primary text-on-primary border-2 border-ink rounded-sm shadow-brutal text-[15px] font-semibold transition-transform duration-100 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-70"
        >
          {isFinishing ? "Finalizando compra..." : "Finalizar compra"}
        </button>
      </footer>

      {/* Confirmación cuando hay 0 ítems marcados */}
      {confirmandoCero ? (
        <div
          className="fixed inset-0 z-40 bg-ink/60 flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-zero-title"
        >
          <div className="w-full max-w-md bg-surface border-2 border-ink rounded-sm p-4 shadow-[4px_4px_0_0_var(--color-ink)]">
            <h2
              id="confirm-zero-title"
              className="font-display text-xl font-semibold text-on-surface mb-1"
            >
              Ningún artículo en carrito
            </h2>
            <p className="text-[14px] text-on-surface-variant mb-4">
              No has marcado ningún artículo como comprado. Si finalizas ahora,
              ningún artículo regresará a tu alacena.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmandoCero(false)}
                className="flex-1 min-h-11 px-4 py-2 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm text-[15px] font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isFinishing}
                onClick={ejecutarFinalizarCompra}
                className="flex-1 min-h-11 px-4 py-2 bg-error text-on-error border-2 border-ink rounded-sm shadow-brutal text-[15px] font-semibold"
              >
                Finalizar igual
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
