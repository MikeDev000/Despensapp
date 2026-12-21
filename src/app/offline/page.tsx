import { WarningIcon } from "@/components/ui/Icons";

export default function OfflinePage() {
  return (
    <div className="min-h-screen w-full max-w-md mx-auto flex flex-col justify-center bg-surface border-x border-outline-variant px-4 py-8">
      <div className="border-2 border-ink rounded-sm bg-surface-container-low p-6 text-center shadow-brutal">
        <WarningIcon className="w-10 h-10 mx-auto mb-3 text-warning" />
        <h1 className="font-display text-2xl font-bold text-on-surface mb-1">
          Sin conexión
        </h1>
        <p className="text-[14px] text-on-surface-variant mb-5">
          Esta vista no está guardada en el dispositivo. Abre Mi Despensa o tu
          Lista de Compras para trabajar con los últimos datos descargados.
        </p>
        <div className="flex flex-col gap-2">
          <a
            href="/alacena"
            className="inline-flex items-center justify-center min-h-12 px-5 py-2.5 bg-primary text-on-primary border-2 border-ink rounded-sm btn-brutal text-[15px] font-semibold"
          >
            Ir a Mi Despensa
          </a>
          <a
            href="/lista"
            className="inline-flex items-center justify-center min-h-12 px-5 py-2.5 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm btn-brutal text-[15px] font-semibold"
          >
            Ir a Lista de Compras
          </a>
        </div>
      </div>
    </div>
  );
}
