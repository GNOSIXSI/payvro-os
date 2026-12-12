"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BotonSalir } from "@/components/boton-salir";
import { EtiquetaDemo } from "@/components/etiqueta-demo";
import { BotonNuevoCobro, EnlacesPanel } from "@/components/nav-panel";
import { Avatar } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Sidebar, SidebarInset, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export function ShellPanel({
  children,
  modo,
  nombre,
}: {
  children: ReactNode;
  modo: "demo" | "live" | undefined;
  nombre: string;
}) {
  return (
    <SidebarProvider>
      <div className="min-h-screen bg-paper">
        {modo === "demo" ? <BandaDemo /> : null}
        <div className="md:flex">
          <Sidebar>
            <BarraLateral nombre={nombre} modo={modo} />
          </Sidebar>
          <SidebarInset>
            <EncabezadoMovil modo={modo} />
            <main className="payvro-entrada min-w-0 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-10">{children}</main>
          </SidebarInset>
        </div>
        <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-white/95 backdrop-blur-sm md:hidden">
          <EnlacesPanel compacto={false} estirar />
        </nav>
      </div>
    </SidebarProvider>
  );
}

function BandaDemo() {
  return (
    <p className="bg-ink px-4 py-2 text-center text-sm text-white" role="status">
      Modo DEMO: estos cobros son de práctica y no se mueve dinero real.
    </p>
  );
}

function InsigniaModo({ modo }: { modo: "demo" | "live" | undefined }) {
  if (modo === "demo") {
    return <EtiquetaDemo />;
  }
  if (modo === "live") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold tracking-wide text-emerald-800">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-600" />
        LIVE
      </span>
    );
  }
  return null;
}

function BarraLateral({ nombre, modo }: { nombre: string; modo: "demo" | "live" | undefined }) {
  const { colapsado } = useSidebar();
  const esNombreGenerico = nombre.trim() === "" || nombre === "PAYVRO" || nombre === "Mi negocio";

  return (
    <div className="flex h-full flex-col gap-4 px-3 py-4">
      <div className={colapsado ? "flex flex-col items-center gap-2" : "flex items-center justify-between gap-2 px-1"}>
        <Link
          href="/"
          title="Ver inicio"
          aria-label="PAYVRO — Ver inicio"
          className="inline-flex min-h-10 items-center rounded-md"
        >
          {colapsado ? (
            <Image
              src="/brand/payvro-isotipo-color.svg"
              alt=""
              width={32}
              height={32}
              className="size-8 shrink-0"
              priority
            />
          ) : (
            <Image
              src="/brand/payvro-logo-claro.svg"
              alt=""
              width={126}
              height={26}
              className="h-[25px] w-auto shrink-0"
              priority
            />
          )}
        </Link>
        <SidebarTrigger />
      </div>

      {!colapsado && modo ? (
        <div className="flex items-center justify-between px-1">
          <InsigniaModo modo={modo} />
          <Link href="/" className="text-xs font-medium text-muted hover:text-petroleo hover:underline">
            Ver inicio
          </Link>
        </div>
      ) : null}

      <BotonNuevoCobro compacto={colapsado} />

      <nav aria-label="Secciones" className="flex flex-col gap-1">
        <EnlacesPanel compacto={colapsado} />
      </nav>

      <div className="mt-auto flex flex-col gap-2 pt-2">
        <Separator />
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-xl bg-paper/75 p-2",
            colapsado ? "justify-center p-1.5" : undefined,
          )}
        >
          <Avatar texto={nombre} />
          {!colapsado ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{nombre}</p>
              <div className="flex items-center gap-2 text-xs text-muted">
                <span>{modo === "live" ? "Panel LIVE" : "Modo práctica"}</span>
                {esNombreGenerico ? (
                  <Link href="/panel/ajustes" className="font-medium text-petroleo hover:underline">
                    Personalizar
                  </Link>
                ) : null}
              </div>
            </div>
          ) : (
            <span className="sr-only">{nombre}</span>
          )}
        </div>

        <div className="flex flex-col gap-0.5">
          <Link
            href="/"
            title={colapsado ? "Sitio público" : undefined}
            className={cn(
              "payvro-btn inline-flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-muted hover:bg-paper hover:text-ink",
              colapsado ? "justify-center" : "w-full",
            )}
          >
            <IconoSitio />
            <span className={colapsado ? "sr-only" : undefined}>Sitio público</span>
          </Link>
          <BotonSalir compacto={colapsado} />
        </div>
      </div>
    </div>
  );
}

function EncabezadoMovil({ modo }: { modo: "demo" | "live" | undefined }) {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-paper/95 px-4 py-2 backdrop-blur-sm md:hidden">
      <div className="flex min-w-0 items-center gap-2">
        <Link href="/" title="Ver inicio" className="inline-flex min-h-11 min-w-0 items-center">
          <Image
            src="/brand/payvro-logo-claro.svg"
            alt="PAYVRO"
            width={112}
            height={23}
            className="h-[22px] w-auto"
            priority
          />
        </Link>
        {modo === "live" ? <InsigniaModo modo="live" /> : null}
      </div>
      <BotonNuevoCobro compacto={false} />
    </header>
  );
}

function IconoSitio() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  );
}
