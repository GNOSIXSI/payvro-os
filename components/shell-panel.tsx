"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { EtiquetaDemo } from "@/components/etiqueta-demo";
import { MenuPerfil } from "@/components/menu-perfil";
import { BotonNuevoCobro, EnlacesPanel } from "@/components/nav-panel";
import { OnboardingPanel } from "@/components/onboarding-panel";
import { TemaPayvro } from "@/components/tema-payvro";
import { Sidebar, SidebarInset, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";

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
      <TemaPayvro />
      <OnboardingPanel />
      <div className="min-h-screen bg-paper">
        <div className="md:flex">
          <Sidebar>
            <BarraLateral nombre={nombre} />
          </Sidebar>
          <SidebarInset>
            {modo === "demo" ? <BandaDemo /> : null}
            <EncabezadoMovil nombre={nombre} />
            <main className="payvro-panel-llegada min-w-0 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-10">{children}</main>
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
    <div className="flex flex-wrap items-center justify-center gap-2 bg-ink px-4 py-2 text-white" role="status">
      <p className="text-center text-sm">Modo DEMO: estos cobros son de práctica y no se mueve dinero real.</p>
      <EtiquetaDemo />
    </div>
  );
}

function BarraLateral({ nombre }: { nombre: string }) {
  const { colapsado } = useSidebar();

  return (
    <div className="flex min-h-full min-w-0 shrink-0 flex-col gap-4 overflow-x-hidden px-2.5 py-4">
      <div className={colapsado ? "flex flex-col-reverse items-center gap-2" : "flex items-center justify-between gap-2"}>
        <Link href="/panel" aria-label="PAYVRO" className="inline-flex min-h-11 items-center rounded-md px-1">
          {colapsado ? (
            <Image src="/brand/payvro-isotipo-color.svg" alt="" width={32} height={32} className="size-8 shrink-0" priority />
          ) : (
            <>
              <Image src="/brand/payvro-logo-claro.svg" alt="" width={126} height={26} className="h-[25px] w-auto shrink-0 dark:hidden" priority />
              <Image src="/brand/payvro-logo-oscuro.svg" alt="" width={126} height={26} className="hidden h-[25px] w-auto shrink-0 dark:block" priority />
            </>
          )}
        </Link>
        <SidebarTrigger />
      </div>

      <BotonNuevoCobro compacto={colapsado} />

      <nav aria-label="Secciones" className="flex flex-col gap-1">
        <EnlacesPanel compacto={colapsado} />
      </nav>

      <div className="mt-auto flex flex-col gap-2">
        <MenuPerfil nombre={nombre} compacto={colapsado} hacia="arriba" />
      </div>
    </div>
  );
}

function EncabezadoMovil({ nombre }: { nombre: string }) {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-paper/95 px-4 py-2 backdrop-blur-sm md:hidden">
      <Link href="/panel" aria-label="PAYVRO" className="inline-flex min-h-11 min-w-0 items-center">
        <Image src="/brand/payvro-logo-claro.svg" alt="" width={112} height={23} className="h-[22px] w-auto dark:hidden" priority />
        <Image src="/brand/payvro-logo-oscuro.svg" alt="" width={112} height={23} className="hidden h-[22px] w-auto dark:block" priority />
      </Link>
      <div className="flex items-center gap-2">
        <BotonNuevoCobro compacto />
        <MenuPerfil nombre={nombre} compacto hacia="abajo" />
      </div>
    </header>
  );
}
