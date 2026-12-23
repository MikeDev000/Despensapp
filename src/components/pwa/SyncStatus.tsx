"use client";

import Link from "next/link";
import type { EstadoSync } from "@/components/pwa/useOfflineSync";
import { CloseIcon } from "@/components/ui/Icons";

interface SyncStatusProps {
  pendientesCount: number;
  estadoSync: EstadoSync;
  conflictos: string[];
  onDescartarConflictos: () => void;
}

export function SyncStatusBadge({
  pendientesCount,
  estadoSync,
}: Pick<SyncStatusProps, "pendientesCount" | "estadoSync">) {
  if (estadoSync === "auth_required") {
    return (
      <Link
        href="/login"
        className="inline-flex items-center px-2 py-0.5 bg-error-container text-on-error-container border border-ink rounded-xs font-mono text-[11px] font-semibold underline"
      >
        Inicia sesión ({pendientesCount})
      </Link>
    );
  }

  if (estadoSync === "syncing") {
    return (
      <span
        role="status"
        className="inline-flex items-center px-2 py-0.5 bg-warning-container text-on-warning-container border border-ink rounded-xs font-mono text-[11px] font-semibold"
      >
        Sincronizando...
      </span>
    );
  }

  if (pendientesCount > 0) {
    return (
      <span
        role="status"
        className="inline-flex items-center px-2 py-0.5 bg-warning-container text-on-warning-container border border-ink rounded-xs font-mono text-[11px] font-semibold tabular-nums"
      >
        {pendientesCount} {pendientesCount === 1 ? "pendiente" : "pendientes"}
      </span>
    );
  }

  if (estadoSync === "synced") {
    return (
      <span
        role="status"
        className="inline-flex items-center px-2 py-0.5 bg-secondary-container text-on-secondary-container border border-ink rounded-xs font-mono text-[11px] font-semibold"
      >
        Sincronizado
      </span>
    );
  }

  return null;
}

export function SyncConflictsAlert({
  conflictos,
  onDescartarConflictos,
}: Pick<SyncStatusProps, "conflictos" | "onDescartarConflictos">) {
  if (conflictos.length === 0) {
    return null;
  }

  return (
    <div
      role="alert"
      className="mb-3 px-3 py-2 bg-warning-container text-on-warning-container border-2 border-ink rounded-sm flex items-start justify-between gap-2"
    >
      <p className="text-[13px] leading-[18px]">
        {conflictos.length === 1
          ? "1 cambio no se aplicó porque los datos cambiaron en el servidor."
          : `${conflictos.length} cambios no se aplicaron porque los datos cambiaron en el servidor.`}
      </p>
      <button
        type="button"
        onClick={onDescartarConflictos}
        aria-label="Cerrar aviso"
        className="shrink-0 inline-flex items-center justify-center w-7 h-7 border border-ink rounded-xs bg-surface-container-lowest text-on-surface"
      >
        <CloseIcon className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
