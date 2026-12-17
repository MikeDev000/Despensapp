"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@/components/ui/Icons";

const STORAGE_KEY = "mi-despensa-theme";
const THEME_EVENT = "mi-despensa-theme-change";

function subscribe(callback: () => void): () => void {
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot(): boolean {
  return document.documentElement.getAttribute("data-theme") === "dark";
}

function getServerSnapshot(): boolean {
  return false;
}

export function ThemeToggle() {
  const esOscuro = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  function handleToggle() {
    const siguienteOscuro = !esOscuro;

    if (siguienteOscuro) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }

    try {
      localStorage.setItem(STORAGE_KEY, siguienteOscuro ? "dark" : "light");
    } catch {
      // Ignorar si storage está bloqueado
    }

    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={esOscuro}
      aria-label={esOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      title={esOscuro ? "Modo claro" : "Modo oscuro"}
      className="inline-flex items-center justify-center w-11 h-11 bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm btn-brutal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      {esOscuro ? (
        <SunIcon className="w-5 h-5" />
      ) : (
        <MoonIcon className="w-5 h-5" />
      )}
    </button>
  );
}
