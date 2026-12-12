"use client";

import { useClerk } from "@clerk/react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { EVENTO_GUIA } from "@/components/onboarding-panel";
import { aplicarTema, leerTema } from "@/components/tema-payvro";
import { Avatar } from "@/components/ui/avatar";
import { useClerkActivo } from "@/app/providers";
import { cn } from "@/lib/utils";

export function MenuPerfil({
  nombre,
  compacto = false,
  hacia = "arriba",
  abiertoInicial = false,
}: {
  nombre: string;
  compacto?: boolean;
  hacia?: "arriba" | "abajo";
  abiertoInicial?: boolean;
}) {
  const [abierto, setAbierto] = useState(abiertoInicial);
  const raiz = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const etiqueta = `PAYVRO · ${nombre}`;

  useEffect(() => {
    if (!abierto) return;
    function alPulsar(evento: MouseEvent) {
      if (!raiz.current?.contains(evento.target as Node)) {
        setAbierto(false);
      }
    }
    function alTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") setAbierto(false);
    }
    document.addEventListener("mousedown", alPulsar);
    document.addEventListener("keydown", alTecla);
    return () => {
      document.removeEventListener("mousedown", alPulsar);
      document.removeEventListener("keydown", alTecla);
    };
  }, [abierto]);

  return (
    <div ref={raiz} className="relative">
      {abierto ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Cuenta"
          className={cn(
            "absolute z-30 w-56 rounded-xl border border-line bg-white p-1 shadow-lg",
            compacto && hacia === "arriba" ? "bottom-0 left-full ml-2" : undefined,
            compacto && hacia === "abajo" ? "top-full right-0 mt-2" : undefined,
            !compacto && hacia === "arriba" ? "bottom-full left-0 mb-2 w-full" : undefined,
            !compacto && hacia === "abajo" ? "top-full right-0 mt-2" : undefined,
          )}
        >
          <EnlaceMenu href="/panel/ajustes" onElegir={() => setAbierto(false)}>
            Ajustes
          </EnlaceMenu>
          <button
            type="button"
            role="menuitem"
            className="payvro-btn flex min-h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left text-sm font-medium text-ink hover:bg-paper"
            onClick={() => aplicarTema(leerTema() === "oscuro" ? "claro" : "oscuro")}
          >
            Tema Claro / Oscuro
          </button>
          <button
            type="button"
            role="menuitem"
            className="payvro-btn flex min-h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left text-sm font-medium text-ink hover:bg-paper"
            onClick={() => {
              window.dispatchEvent(new Event(EVENTO_GUIA));
              setAbierto(false);
            }}
          >
            Guía rápida
          </button>
          <div className="my-1 h-px bg-line" role="separator" />
          <CerrarSesion onElegir={() => setAbierto(false)} />
        </div>
      ) : null}
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={menuId}
        aria-label={etiqueta}
        onClick={() => setAbierto((valor) => !valor)}
        className={cn(
          "payvro-btn flex w-full cursor-pointer items-center gap-2.5 rounded-xl bg-paper/75 p-2 text-left hover:bg-paper",
          compacto ? "justify-center p-1.5" : undefined,
        )}
      >
        <Avatar texto={nombre} />
        {compacto ? (
          <span className="sr-only">{etiqueta}</span>
        ) : (
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
            PAYVRO · <span>{nombre}</span>
          </span>
        )}
      </button>
    </div>
  );
}

function EnlaceMenu({ href, onElegir, children }: { href: string; onElegir: () => void; children: string }) {
  return (
    <Link
      href={href}
      role="menuitem"
      onClick={onElegir}
      className="payvro-btn flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-ink hover:bg-paper"
    >
      {children}
    </Link>
  );
}

function CerrarSesion({ onElegir }: { onElegir: () => void }) {
  const clase =
    "payvro-btn flex min-h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left text-sm font-medium text-ink hover:bg-[#FDECEC] hover:text-[#9F1239]";
  const conClerk = useClerkActivo();
  if (!conClerk) {
    return (
      <Link href="/" role="menuitem" className={clase} onClick={onElegir}>
        Cerrar sesión
      </Link>
    );
  }
  return <CerrarSesionClerk className={clase} onElegir={onElegir} />;
}

function CerrarSesionClerk({ className, onElegir }: { className: string; onElegir: () => void }) {
  const { signOut } = useClerk();
  const [saliendo, setSaliendo] = useState(false);

  async function cerrar() {
    setSaliendo(true);
    onElegir();
    try {
      await signOut({ redirectUrl: "/" });
    } catch {
      setSaliendo(false);
    }
  }

  return (
    <button type="button" role="menuitem" disabled={saliendo} className={className} onClick={() => void cerrar()}>
      {saliendo ? "Saliendo…" : "Cerrar sesión"}
    </button>
  );
}
