"use client";

import { useEffect } from "react";
import { CloseIcon, WarningIcon } from "@/components/ui/Icons";

interface ContinuarListaDialogProps {
  enCarrito: number;
  pendientes: number;
  isPending: boolean;
  onContinuar: () => void;
  onRegenerar: () => void;
  onClose: () => void;
}

export function ContinuarListaDialog({
  enCarrito,
  pendientes,
  isPending,
  onContinuar,
  onRegenerar,
  onClose,
}: ContinuarListaDialogProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isPending) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPending, onClose]);

  const textoCarrito =
    enCarrito === 1 ? "1 artículo en el carrito" : `${enCarrito} artículos en el carrito`;
  const textoPendientes =
    pendientes === 1 ? "1 sin comprar" : `${pendientes} sin comprar`;

  return (
    <div
      className="fixed inset-0 z-40 bg-ink/60 flex items-end sm:items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="continuar-lista-title"
    >
      <div className="w-full max-w-md bg-surface border-2 border-ink rounded-sm p-4 shadow-[4px_4px_0_0_var(--color-ink)]">
        <div className="flex items-center justify-between gap-2 border-b-2 border-ink pb-2 mb-3">
          <div className="flex items-center gap-2">
            <WarningIcon className="w-5 h-5 text-warning shrink-0" />
            <h2
              id="continuar-lista-title"
              className="font-display text-xl font-semibold text-on-surface"
            >
              Compra en curso
            </h2>
          </div>
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            aria-label="Cerrar"
            className="inline-flex items-center justify-center w-11 h-11 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm btn-brutal focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-60"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="px-3 py-2.5 mb-3 bg-warning-container text-on-warning-container border border-ink rounded-xs text-[14px] leading-5">
          Tienes <strong>{textoCarrito}</strong> y{" "}
          <strong>{textoPendientes}</strong> en tu lista actual.
        </div>

        <p className="text-[13px] text-on-surface-variant mb-4">
          Si regeneras, la lista se recalculará con los faltantes actuales de tu
          alacena y se conservarán marcados los artículos que ya están en tu
          carrito y sigan en la lista.
        </p>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={isPending}
            onClick={onContinuar}
            className="w-full min-h-12 px-4 py-2.5 bg-primary text-on-primary border-2 border-ink rounded-sm btn-brutal text-[15px] font-semibold disabled:opacity-60"
          >
            {isPending ? "Abriendo..." : "Continuar lista"}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={onRegenerar}
            className="w-full min-h-12 px-4 py-2.5 bg-warning text-on-warning border-2 border-ink rounded-sm btn-brutal text-[15px] font-semibold disabled:opacity-60"
          >
            {isPending ? "Regenerando..." : "Regenerar lista"}
          </button>
        </div>
      </div>
    </div>
  );
}
