export type ForzarIrDeCompras = "continuar" | "regenerar";

export type DecisionIrDeCompras =
  | "generar"
  | "continuar"
  | "regenerar"
  | "confirmar";

export interface ContextoIrDeCompras {
  existeBorrador: boolean;
  enCarrito: number;
  forzar?: ForzarIrDeCompras;
}

/**
 * Decide qué hacer al accionar "Ir de compras":
 * - Sin borrador previo -> generar lista nueva.
 * - Borrador con 0 artículos en carrito -> regenerar automáticamente desde alacena.
 * - Borrador con >= 1 artículo en carrito y sin confirmación explícita -> pedir confirmación.
 * - Con `forzar` explícito -> aplicar continuar o regenerar.
 */
export function decidirAccionIrDeCompras(
  ctx: ContextoIrDeCompras,
): DecisionIrDeCompras {
  if (!ctx.existeBorrador) {
    return "generar";
  }

  if (ctx.forzar === "continuar") {
    return "continuar";
  }

  if (ctx.forzar === "regenerar") {
    return "regenerar";
  }

  if (ctx.enCarrito === 0) {
    return "regenerar";
  }

  return "confirmar";
}
