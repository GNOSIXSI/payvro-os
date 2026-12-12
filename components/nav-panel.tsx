"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const ENTRADAS = [
  { href: "/panel", etiqueta: "Inicio", clave: "inicio" },
  { href: "/panel/cobros", etiqueta: "Cobros", clave: "cobros" },
  { href: "/panel/asistente", etiqueta: "Agente", clave: "agente" },
  { href: "/panel/ajustes", etiqueta: "Ajustes", clave: "ajustes" },
] as const;

export function EnlacesPanel({ compacto, estirar = false }: { compacto: boolean; estirar?: boolean }) {
  const ruta = usePathname() ?? "/panel";
  return (
    <>
      {ENTRADAS.map((entrada) => (
        <Enlace
          key={entrada.clave}
          href={entrada.href}
          etiqueta={entrada.etiqueta}
          activo={activoDe(entrada.clave, ruta)}
          compacto={compacto}
          estirar={estirar}
        >
          <Icono clave={entrada.clave} activo={activoDe(entrada.clave, ruta)} />
        </Enlace>
      ))}
    </>
  );
}

export function BotonNuevoCobro({ compacto }: { compacto: boolean }) {
  return (
    <Link
      href="/panel/nuevo"
      title={compacto ? "Nuevo cobro" : undefined}
      className={cn(
        "payvro-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-petroleo px-3.5 text-sm font-semibold text-white shadow-xs hover:bg-ink",
        compacto ? "px-0" : undefined,
      )}
    >
      <IconoMas />
      <span className={compacto ? "sr-only" : undefined}>Nuevo cobro</span>
    </Link>
  );
}

export function activoDe(clave: string, ruta: string): boolean {
  if (clave === "ajustes") {
    return ruta.startsWith("/panel/ajustes");
  }
  if (clave === "agente") {
    return ruta.startsWith("/panel/asistente");
  }
  if (clave === "cobros") {
    return ruta.startsWith("/panel/cobros");
  }
  return ruta === "/panel";
}

function Enlace({
  href,
  etiqueta,
  activo,
  compacto,
  estirar,
  children,
}: {
  href: string;
  etiqueta: string;
  activo: boolean;
  compacto: boolean;
  estirar: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={activo ? "page" : undefined}
      title={compacto ? etiqueta : undefined}
      className={cn(
        "payvro-btn inline-flex items-center rounded-lg font-medium",
        estirar
          ? "min-h-14 flex-1 flex-col justify-center gap-0.5 rounded-none px-1 py-1.5 text-[11px]"
          : cn("min-h-10 gap-2.5 px-3 text-sm", compacto ? "justify-center px-0" : undefined),
        activo
          ? estirar
            ? "bg-paper font-semibold text-petroleo"
            : "bg-paper font-semibold text-ink shadow-[inset_0_0_0_1px_var(--line)]"
          : "text-muted hover:bg-paper/75 hover:text-ink",
      )}
    >
      {children}
      <span className={compacto ? "sr-only" : undefined}>{etiqueta}</span>
    </Link>
  );
}

function Icono({ clave, activo }: { clave: string; activo: boolean }) {
  const clase = cn("size-[18px] shrink-0", activo ? "text-petroleo" : "text-current");
  if (clave === "cobros") {
    return <IconoCobros className={clase} />;
  }
  if (clave === "agente") {
    return <IconoAgente className={clase} />;
  }
  if (clave === "ajustes") {
    return <IconoAjustes className={clase} />;
  }
  return <IconoInicio className={clase} />;
}

function IconoInicio({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  );
}

function IconoCobros({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6h16M4 12h16M4 18h10" />
      <circle cx="19" cy="18" r="2" />
    </svg>
  );
}

function IconoAgente({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

function IconoAjustes({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
    </svg>
  );
}

function IconoMas() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
