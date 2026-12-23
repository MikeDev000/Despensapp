"use client";

import { useEffect, useOptimistic, useState, useTransition } from "react";
import { toggleEnStock } from "@/app/alacena/actions";
import { irDeCompras } from "@/app/lista/actions";
import { BudgetDialog } from "@/components/alacena/BudgetDialog";
import { ContinuarListaDialog } from "@/components/alacena/ContinuarListaDialog";
import { ItemFormDialog } from "@/components/alacena/ItemFormDialog";
import { AccountMenu, type CuentaVista } from "@/components/auth/AccountMenu";
import {
  SyncConflictsAlert,
  SyncStatusBadge,
} from "@/components/pwa/SyncStatus";
import { esErrorDeRed, useOfflineSync } from "@/components/pwa/useOfflineSync";
import { EditIcon, PlusIcon, SearchIcon } from "@/components/ui/Icons";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import type { Articulo } from "@/core/domain/types";
import { calcularCostoItemCentavos } from "@/core/engine/generarListaCompras";
import { resumenFaltantes } from "@/core/engine/resumenFaltantes";
import { aplicarPendientesAlacena } from "@/core/offline/cola";
import type { SnapshotAlacena } from "@/core/offline/types";
import { formatMXN } from "@/core/money/centavos";
import {
  formatearFechaSnapshot,
  guardarSnapshotAlacena,
  leerSnapshotAlacena,
} from "@/infrastructure/offline/snapshot.store";

export type FiltroAlacena = "out" | "all" | "in";

interface PantryViewProps {
  cuenta: CuentaVista;
  articulos: Articulo[];
  presupuestoLimiteCentavos: number;
  filtroInicial: FiltroAlacena;
}

export function PantryView({
  cuenta,
  articulos,
  presupuestoLimiteCentavos,
  filtroInicial,
}: PantryViewProps) {
  const {
    online,
    pendientes,
    estadoSync,
    conflictos,
    encolar,
    descartarConflictos,
  } = useOfflineSync(cuenta.id);

  const [snapshotLocal, setSnapshotLocal] = useState<SnapshotAlacena | null>(
    null,
  );
  const [filtro, setFiltro] = useState<FiltroAlacena>(filtroInicial);
  const [busqueda, setBusqueda] = useState("");
  const [modalArticulo, setModalArticulo] = useState<
    Articulo | null | undefined
  >(undefined);
  const [modalPresupuesto, setModalPresupuesto] = useState(false);
  const [confirmacionLista, setConfirmacionLista] = useState<{
    enCarrito: number;
    pendientes: number;
  } | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [, startToggleTransition] = useTransition();
  const [isGoingShopping, startShopTransition] = useTransition();

  useEffect(() => {
    let cancelado = false;

    if (online) {
      void guardarSnapshotAlacena({
        usuarioId: cuenta.id,
        articulos,
        presupuestoLimiteCentavos,
      });
    } else {
      leerSnapshotAlacena(cuenta.id).then((snap) => {
        if (!cancelado && snap) {
          setSnapshotLocal(snap);
        }
      });
    }

    return () => {
      cancelado = true;
    };
  }, [online, cuenta.id, articulos, presupuestoLimiteCentavos]);

  const articulosFuente =
    !online && snapshotLocal ? snapshotLocal.articulos : articulos;
  const presupuestoFuente =
    !online && snapshotLocal
      ? snapshotLocal.presupuestoLimiteCentavos
      : presupuestoLimiteCentavos;

  const articulosConPendientes = aplicarPendientesAlacena(
    articulosFuente,
    pendientes,
    cuenta.id,
  );

  const [optimisticArticulos, applyOptimisticStock] = useOptimistic(
    articulosConPendientes,
    (
      state: Articulo[],
      update: { id: string; enStock: boolean },
    ): Articulo[] =>
      state.map((item) =>
        item.id === update.id ? { ...item, enStock: update.enStock } : item,
      ),
  );

  const resumen = resumenFaltantes(optimisticArticulos);
  const countAll = optimisticArticulos.length;
  const countOut = resumen.count;
  const countIn = countAll - countOut;

  const query = busqueda.trim().toLowerCase();
  const visibles = optimisticArticulos.filter((item) => {
    if (filtro === "out" && item.enStock) return false;
    if (filtro === "in" && !item.enStock) return false;
    if (query.length > 0 && !item.nombre.toLowerCase().includes(query)) {
      return false;
    }
    return true;
  });

  function handleToggleStock(item: Articulo) {
    setFeedbackError(null);
    const nextStock = !item.enStock;

    if (!online) {
      void encolar({ tipo: "stock", articuloId: item.id, enStock: nextStock });
      return;
    }

    startToggleTransition(async () => {
      applyOptimisticStock({ id: item.id, enStock: nextStock });
      try {
        const result = await toggleEnStock(item.id, nextStock);
        if (!result.ok) {
          setFeedbackError(result.error);
        }
      } catch (err) {
        if (esErrorDeRed(err)) {
          await encolar({
            tipo: "stock",
            articuloId: item.id,
            enStock: nextStock,
          });
        } else {
          setFeedbackError("No se pudo actualizar el estado del artículo.");
        }
      }
    });
  }

  function handleIrDeCompras(forzar?: "continuar" | "regenerar") {
    if (!online) return;
    setFeedbackError(null);
    startShopTransition(async () => {
      const result = await irDeCompras(forzar);
      if (result && result.ok && result.data.accion === "confirmar") {
        setConfirmacionLista({
          enCarrito: result.data.enCarrito,
          pendientes: result.data.pendientes,
        });
      } else if (result && !result.ok) {
        setFeedbackError(result.error);
      }
    });
  }

  const faltantesTexto = `${countOut} ${countOut === 1 ? "art." : "arts."} · ${formatMXN(resumen.totalCentavos)}`;
  const fechaSnapshot =
    !online && snapshotLocal
      ? formatearFechaSnapshot(snapshotLocal.guardadoEn)
      : "";

  return (
    <div className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-surface border-x border-outline-variant">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-surface border-b-2 border-ink px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-2xl leading-7 font-bold tracking-tight text-on-surface">
                Mi Despensa
              </h1>
              <SyncStatusBadge
                pendientesCount={pendientes.length}
                estadoSync={estadoSync}
              />
            </div>
            <p className="text-[13px] leading-[18px] text-on-surface-variant truncate">
              {fechaSnapshot
                ? `Datos guardados el ${fechaSnapshot}`
                : (cuenta.nombreCasa ?? "Control de inventario del hogar")}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeToggle />
            <AccountMenu
              cuenta={cuenta}
              online={online}
              pendientesCount={pendientes.length}
            />
            <button
              type="button"
              disabled={!online}
              title={!online ? "Requiere conexión" : "Agregar artículo"}
              onClick={() => setModalArticulo(null)}
              className="inline-flex items-center justify-center gap-1 min-h-11 px-3 py-2 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm btn-brutal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50"
            >
              <PlusIcon className="w-4 h-4" />
              <span className="text-[15px] font-semibold">Artículo</span>
            </button>
          </div>
        </div>

        {/* Compact Budget & Missing Summary Bar */}
        <div className="bg-surface-container-lowest border-2 border-ink rounded-sm px-3 py-2 flex items-center justify-between gap-2 mb-3">
          <div className="flex flex-col">
            <span className="font-mono text-xs font-semibold tracking-wider text-on-surface-variant">
              FALTANTES
            </span>
            <span className="font-mono text-[15px] font-semibold text-on-surface tabular-nums">
              {faltantesTexto}
            </span>
          </div>
          <div className="h-8 w-px bg-outline-variant" aria-hidden="true" />
          <button
            type="button"
            disabled={!online}
            title={!online ? "Requiere conexión" : "Ajustar presupuesto"}
            onClick={() => setModalPresupuesto(true)}
            className="flex items-center gap-2 text-right min-h-11 px-2 rounded-xs hover:bg-surface-container-low transition-transform duration-100 active:translate-y-px focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-50"
          >
            <div className="flex flex-col items-end">
              <span className="font-mono text-xs font-semibold tracking-wider text-on-surface-variant">
                PRESUPUESTO
              </span>
              <span className="font-mono text-[15px] font-semibold text-primary tabular-nums">
                {formatMXN(presupuestoFuente, { conSufijo: true })}
              </span>
            </div>
            <EditIcon className="w-4 h-4 text-on-surface-variant shrink-0" />
          </button>
        </div>

        {/* Search + Filter Tabs */}
        <div className="flex flex-col gap-2">
          <label className="relative flex items-center w-full">
            <span className="sr-only">Buscar en alacena</span>
            <SearchIcon className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar en alacena..."
              className="w-full min-h-11 pl-10 pr-3 py-2 bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant border-2 border-ink rounded-sm text-[15px] focus:border-primary focus:outline-none"
            />
          </label>

          <div
            className="grid grid-cols-3 gap-1.5"
            role="tablist"
            aria-label="Filtrar artículos por disponibilidad"
          >
            {(
              [
                { id: "out", label: `Se acabó (${countOut})` },
                { id: "all", label: `Todos (${countAll})` },
                { id: "in", label: `Hay (${countIn})` },
              ] as const
            ).map((tab) => {
              const selected = filtro === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setFiltro(tab.id)}
                  className={`min-h-11 px-2 py-1.5 border-2 border-ink rounded-sm btn-brutal font-mono text-xs font-semibold ${
                    selected
                      ? "bg-ink text-surface"
                      : "bg-surface-container-lowest text-on-surface"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Pantry List */}
      <main className="flex-1 px-4 py-4 pb-28">
        <SyncConflictsAlert
          conflictos={conflictos}
          onDescartarConflictos={descartarConflictos}
        />

        {feedbackError ? (
          <p
            role="alert"
            className="mb-3 px-3 py-2 bg-error-container text-on-error-container border-2 border-ink rounded-sm text-[13px] font-medium"
          >
            {feedbackError}
          </p>
        ) : null}

        {countAll === 0 ? (
          <div className="border-2 border-ink rounded-sm bg-surface-container-low p-6 text-center mt-2">
            <p className="text-base font-semibold text-on-surface mb-1">
              Tu despensa está vacía
            </p>
            <p className="text-[13px] text-on-surface-variant mb-4">
              Agrega los artículos habituales de tu casa para empezar a llevar el
              control de tu alacena.
            </p>
            {online ? (
              <button
                type="button"
                onClick={() => setModalArticulo(null)}
                className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2 bg-primary text-on-primary border-2 border-ink rounded-sm btn-brutal text-[14px] font-semibold"
              >
                <PlusIcon className="w-4 h-4" />
                Agregar primer artículo
              </button>
            ) : null}
          </div>
        ) : visibles.length === 0 ? (
          <div className="border-2 border-ink rounded-sm bg-surface-container-low p-6 text-center mt-2">
            <p className="text-base font-semibold text-on-surface mb-1">
              Sin artículos en esta vista
            </p>
            <p className="text-[13px] text-on-surface-variant">
              Cambia el filtro o agrega un nuevo artículo a tu alacena.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {visibles.map((item) => {
              const costoTotal = calcularCostoItemCentavos(
                item.precioUnitarioCentavos,
                item.cantidadCompra,
              );
              const detalleCantidad = item.presentacion
                ? `${item.cantidadCompra} × ${item.presentacion}`
                : `${item.cantidadCompra} ${item.cantidadCompra === 1 ? "pza" : "pzas"}`;

              return (
                <li
                  key={item.id}
                  className="bg-surface-container-lowest border-2 border-ink rounded-sm px-3 py-2.5 flex items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    disabled={!online}
                    title={!online ? "Editar requiere conexión" : undefined}
                    onClick={() => setModalArticulo(item)}
                    className="flex-1 min-w-0 text-left focus-visible:outline-2 focus-visible:outline-ink rounded-xs disabled:cursor-default"
                  >
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <PriorityBadge prioridad={item.prioridad} />
                      <span className="text-[15px] font-semibold text-on-surface truncate">
                        {item.nombre}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs text-on-surface-variant tabular-nums">
                      <span>{detalleCantidad}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {item.precioUnitarioCentavos === null
                          ? "Sin precio"
                          : formatMXN(costoTotal)}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleStock(item)}
                    aria-pressed={!item.enStock}
                    className={`shrink-0 min-h-11 min-w-[96px] px-3 py-2 border-2 border-ink rounded-sm btn-brutal font-mono text-xs font-semibold focus-visible:outline-2 focus-visible:outline-ink ${
                      item.enStock
                        ? "bg-secondary-container text-on-secondary-container"
                        : "bg-error-container text-on-error-container"
                    }`}
                  >
                    {item.enStock ? "Hay" : "Se acabó"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {/* Sticky Bottom Action Dock */}
      <footer className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-20 bg-surface border-t-2 border-ink px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {online ? (
          <button
            type="button"
            onClick={() => handleIrDeCompras()}
            disabled={isGoingShopping}
            className="w-full inline-flex items-center justify-between min-h-12 px-5 py-3 bg-primary text-on-primary border-2 border-ink rounded-sm btn-brutal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-70"
          >
            <span className="text-[15px] font-semibold">
              {isGoingShopping ? "Generando lista..." : "Ir de compras"}
            </span>
            <span className="font-mono text-[15px] font-semibold tabular-nums">
              {faltantesTexto}
            </span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled
              className="flex-1 inline-flex items-center justify-between min-h-12 px-4 py-3 bg-surface-container-high text-on-surface-variant border-2 border-ink rounded-sm opacity-75"
            >
              <span className="text-[14px] font-semibold">Ir de compras</span>
              <span className="font-mono text-xs">Requiere conexión</span>
            </button>
            <a
              href="/lista"
              className="shrink-0 inline-flex items-center justify-center min-h-12 px-3.5 py-3 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm btn-brutal font-mono text-xs font-semibold"
            >
              Ver lista
            </a>
          </div>
        )}
      </footer>

      {modalArticulo !== undefined ? (
        <ItemFormDialog
          articulo={modalArticulo}
          onClose={() => setModalArticulo(undefined)}
        />
      ) : null}

      {modalPresupuesto ? (
        <BudgetDialog
          presupuestoActualCentavos={presupuestoFuente}
          onClose={() => setModalPresupuesto(false)}
        />
      ) : null}

      {confirmacionLista ? (
        <ContinuarListaDialog
          enCarrito={confirmacionLista.enCarrito}
          pendientes={confirmacionLista.pendientes}
          isPending={isGoingShopping}
          onContinuar={() => handleIrDeCompras("continuar")}
          onRegenerar={() => handleIrDeCompras("regenerar")}
          onClose={() => setConfirmacionLista(null)}
        />
      ) : null}
    </div>
  );
}
