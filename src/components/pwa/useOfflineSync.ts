"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toggleEnStock } from "@/app/alacena/actions";
import { finalizarCompra, toggleCompradoItem } from "@/app/lista/actions";
import { useConexion } from "@/components/pwa/useConexion";
import type { OperacionPendiente } from "@/core/offline/types";
import {
  adquirirLockSync,
  eliminarOperacionPendiente,
  encolarOperacion,
  liberarLockSync,
  listarOperacionesPendientes,
} from "@/infrastructure/offline/cola.store";

export type EstadoSync = "idle" | "syncing" | "synced";

export function esErrorDeRed(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return true;
  }
  if (error instanceof TypeError) {
    return true;
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("network") ||
      msg.includes("failed to fetch") ||
      msg.includes("load failed") ||
      msg.includes("offline")
    );
  }
  return false;
}

type NuevaOperacion =
  | { tipo: "stock"; articuloId: string; enStock: boolean }
  | {
      tipo: "carrito";
      listaId: string;
      detalleId: string;
      compradoFinal: boolean;
    }
  | { tipo: "finalizar"; listaId: string };

export function useOfflineSync() {
  const online = useConexion();
  const router = useRouter();

  const [pendientes, setPendientes] = useState<OperacionPendiente[]>([]);
  const [estadoSync, setEstadoSync] = useState<EstadoSync>("idle");
  const [conflictos, setConflictos] = useState<string[]>([]);

  const syncingRef = useRef(false);
  const ownerIdRef = useRef<string | null>(null);

  const sincronizarCola = useCallback(async () => {
    if (syncingRef.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    const colaInicial = await listarOperacionesPendientes();
    setPendientes(colaInicial);
    if (colaInicial.length === 0) return;

    if (!ownerIdRef.current) {
      ownerIdRef.current = `tab-${Math.random().toString(36).slice(2, 10)}`;
    }
    const ownerId = ownerIdRef.current;

    const lockOk = await adquirirLockSync(ownerId);
    if (!lockOk) return;

    syncingRef.current = true;
    setEstadoSync("syncing");

    let huboCambios = false;
    const nuevosConflictos: string[] = [];

    try {
      for (const op of colaInicial) {
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          break;
        }

        try {
          let result: { ok: boolean; error?: string };

          if (op.tipo === "stock") {
            result = await toggleEnStock(op.articuloId, op.enStock);
          } else if (op.tipo === "carrito") {
            result = await toggleCompradoItem(
              op.listaId,
              op.detalleId,
              op.compradoFinal,
            );
          } else {
            result = await finalizarCompra(op.listaId);
          }

          if (result.ok) {
            huboCambios = true;
          } else {
            nuevosConflictos.push(
              result.error ?? "Un cambio pendiente ya no aplica.",
            );
          }

          const restantes = await eliminarOperacionPendiente(op.id);
          setPendientes(restantes);
        } catch (err) {
          if (esErrorDeRed(err)) {
            break;
          }
          nuevosConflictos.push("Un cambio pendiente no se pudo aplicar.");
          const restantes = await eliminarOperacionPendiente(op.id);
          setPendientes(restantes);
        }
      }

      if (nuevosConflictos.length > 0) {
        setConflictos((prev) => [...prev, ...nuevosConflictos]);
      }

      if (huboCambios) {
        setEstadoSync("synced");
        router.refresh();
      } else {
        setEstadoSync("idle");
      }
    } finally {
      syncingRef.current = false;
      await liberarLockSync(ownerId);
    }
  }, [router]);

  useEffect(() => {
    let cancelado = false;

    listarOperacionesPendientes().then((ops) => {
      if (cancelado) return;
      setPendientes(ops);
      if (ops.length > 0 && navigator.onLine) {
        void sincronizarCola();
      }
    });

    function handleReconnect() {
      if (navigator.onLine) {
        void sincronizarCola();
      }
    }

    function handleVisibility() {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void sincronizarCola();
      }
    }

    window.addEventListener("online", handleReconnect);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelado = true;
      window.removeEventListener("online", handleReconnect);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [sincronizarCola]);

  const encolar = useCallback(async (op: NuevaOperacion) => {
    const actualizadas = await encolarOperacion(op);
    setPendientes(actualizadas);
    setEstadoSync("idle");
  }, []);

  const descartarConflictos = useCallback(() => {
    setConflictos([]);
  }, []);

  return {
    online,
    pendientes,
    estadoSync,
    conflictos,
    encolar,
    descartarConflictos,
  };
}
