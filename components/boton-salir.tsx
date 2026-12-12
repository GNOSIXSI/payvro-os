"use client";

import { useClerk } from "@clerk/react";
import Link from "next/link";
import { useState } from "react";
import { useClerkActivo } from "@/app/providers";
import { cn } from "@/lib/utils";

export function BotonSalir({ compacto }: { compacto: boolean }) {
  const conClerk = useClerkActivo();
  if (conClerk) {
    return <BotonCerrarSesionLive compacto={compacto} />;
  }
  return (
    <Link
      href="/"
      title={compacto ? "Salir al inicio" : undefined}
      className={cn(
        "payvro-btn inline-flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-muted hover:bg-paper hover:text-ink",
        compacto ? "justify-center" : "w-full",
      )}
    >
      <IconoSalir />
      <span className={compacto ? "sr-only" : undefined}>Salir al inicio</span>
    </Link>
  );
}

function BotonCerrarSesionLive({ compacto }: { compacto: boolean }) {
  const { signOut } = useClerk();
  const [saliendo, setSaliendo] = useState(false);

  async function cerrar() {
    setSaliendo(true);
    try {
      await signOut({ redirectUrl: "/" });
    } catch {
      setSaliendo(false);
    }
  }

  return (
    <button
      type="button"
      disabled={saliendo}
      title={compacto ? "Cerrar sesión" : undefined}
      onClick={() => void cerrar()}
      className={cn(
        "payvro-btn inline-flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-muted hover:bg-paper hover:text-ink disabled:opacity-50",
        compacto ? "justify-center" : "w-full",
      )}
    >
      <IconoSalir />
      <span className={compacto ? "sr-only" : undefined}>{saliendo ? "Saliendo…" : "Cerrar sesión"}</span>
    </button>
  );
}

function IconoSalir() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}
