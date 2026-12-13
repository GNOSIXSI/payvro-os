"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type SidebarEstado = {
  colapsado: boolean;
  alternar: () => void;
};

const SidebarContexto = createContext<SidebarEstado | null>(null);

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [colapsado, setColapsado] = useState(false);
  const alternar = () => setColapsado((actual) => !actual);
  return <SidebarContexto.Provider value={{ colapsado, alternar }}>{children}</SidebarContexto.Provider>;
}

export function useSidebar(): SidebarEstado {
  const valor = useContext(SidebarContexto);
  if (!valor) {
    throw new Error("El menú lateral está fuera de su proveedor.");
  }
  return valor;
}

export function Sidebar({ children }: { children: ReactNode }) {
  const { colapsado } = useSidebar();
  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col overflow-x-hidden overflow-y-auto border-r border-line bg-white md:flex",
        colapsado ? "w-[68px]" : "w-64",
      )}
    >
      {children}
    </aside>
  );
}

export function SidebarInset({ children }: { children: ReactNode }) {
  return <div className="min-w-0 flex-1">{children}</div>;
}

export function SidebarTrigger() {
  const { colapsado, alternar } = useSidebar();
  const etiqueta = colapsado ? "Expandir menú" : "Contraer menú";
  return (
    <button
      type="button"
      className="payvro-btn inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-paper hover:text-ink"
      aria-pressed={colapsado}
      aria-label={etiqueta}
      title={etiqueta}
      onClick={alternar}
    >
      <IconoMenu colapsado={colapsado} />
    </button>
  );
}

function IconoMenu({ colapsado }: { colapsado: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
      {colapsado ? <path d="m14 10 2 2-2 2" /> : <path d="m16 10-2 2 2 2" />}
    </svg>
  );
}
