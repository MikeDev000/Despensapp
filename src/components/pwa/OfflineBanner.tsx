"use client";

import { useConexion } from "@/components/pwa/useConexion";
import { WarningIcon } from "@/components/ui/Icons";

export function OfflineBanner() {
  const online = useConexion();

  if (online) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full max-w-md mx-auto bg-warning-container text-on-warning-container border-x border-b-2 border-ink px-4 py-2 flex items-center gap-2"
    >
      <WarningIcon className="w-4 h-4 shrink-0" />
      <p className="text-[13px] leading-[18px] font-medium">
        Sin conexión · Los cambios se guardarán al reconectar.
      </p>
    </div>
  );
}
