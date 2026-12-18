"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useConexion } from "@/components/pwa/useConexion";

type OfflineSafeLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
};

/**
 * En línea usa <Link> de Next.js (navegación SPA rápida).
 * Sin conexión usa <a> (navegación completa) para que el Service Worker
 * entregue el HTML en caché sin fallar en el fetch RSC.
 */
export function OfflineSafeLink({ href, children, ...rest }: OfflineSafeLinkProps) {
  const online = useConexion();

  if (!online) {
    return (
      <a href={href} className={rest.className} aria-label={rest["aria-label"]}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} {...rest}>
      {children}
    </Link>
  );
}
