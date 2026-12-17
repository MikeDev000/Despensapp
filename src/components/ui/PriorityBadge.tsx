import type { Prioridad } from "@/core/domain/types";

export const PRIORIDAD_LABEL: Record<Prioridad, string> = {
  1: "Esencial",
  2: "Importante",
  3: "Descartable",
};

const PRIORIDAD_STYLES: Record<Prioridad, string> = {
  1: "bg-error-container text-on-error-container border-ink",
  2: "bg-warning-container text-on-warning-container border-ink",
  3: "bg-surface-container-high text-on-surface-variant border-ink",
};

interface PriorityBadgeProps {
  prioridad: Prioridad;
  conTexto?: boolean;
}

export function PriorityBadge({ prioridad, conTexto = false }: PriorityBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 border rounded-xs font-mono text-[11px] leading-4 font-semibold tracking-wide shrink-0 ${PRIORIDAD_STYLES[prioridad]}`}
    >
      P{prioridad}
      {conTexto ? ` · ${PRIORIDAD_LABEL[prioridad]}` : ""}
    </span>
  );
}
