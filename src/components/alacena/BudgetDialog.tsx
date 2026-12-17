"use client";

import { useState, useTransition } from "react";
import { actualizarPresupuesto } from "@/app/alacena/actions";
import { CloseIcon } from "@/components/ui/Icons";
import { fromCentavos } from "@/core/money/centavos";

interface BudgetDialogProps {
  presupuestoActualCentavos: number;
  onClose: () => void;
}

export function BudgetDialog({
  presupuestoActualCentavos,
  onClose,
}: BudgetDialogProps) {
  const [monto, setMonto] = useState(
    String(fromCentavos(presupuestoActualCentavos)),
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = Number(monto);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setError("Ingresa un monto válido mayor o igual a 0.");
      return;
    }

    startTransition(async () => {
      const result = await actualizarPresupuesto(parsed);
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
      aria-labelledby="budget-modal-title"
    >
      <div className="w-full max-w-md bg-surface border-2 border-ink rounded-sm p-4 shadow-[4px_4px_0_0_var(--color-ink)]">
        <div className="flex items-center justify-between gap-2 border-b-2 border-ink pb-2 mb-3">
          <h2
            id="budget-modal-title"
            className="font-display text-xl font-semibold text-on-surface"
          >
            Presupuesto límite
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="inline-flex items-center justify-center w-11 h-11 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm focus-visible:outline-2 focus-visible:outline-ink"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[15px] font-semibold text-on-surface">
              Monto máximo por despensa (MXN)
            </span>
            <input
              type="number"
              required
              min={0}
              step="50"
              inputMode="decimal"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              className="w-full min-h-11 px-3 py-2 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm font-mono text-lg tabular-nums focus:border-primary focus:outline-none"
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
            disabled={isPending}
            className="w-full min-h-12 px-4 py-2.5 bg-primary text-on-primary border-2 border-ink rounded-sm shadow-brutal font-semibold text-[15px] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-60"
          >
            {isPending ? "Guardando..." : "Guardar presupuesto"}
          </button>
        </form>
      </div>
    </div>
  );
}
