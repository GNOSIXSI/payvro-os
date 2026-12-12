"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { DemoFlujoLanding } from "@/components/demo-flujo-landing";
import { PaisajePayvro } from "@/components/paisaje-payvro";
import { RevelarScroll } from "@/components/revelar-scroll";
import { TemaToggle } from "@/components/tema-toggle";
import { Badge } from "@/components/ui/badge";
import { api } from "@/convex/_generated/api";
import { MODO_SIN_DEPLOYMENT } from "@/lib/modo";
import { cn } from "@/lib/utils";

const hasConvexDeployment = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);
const REPOSITORIO = "https://github.com/GNOSIXSI/payvro-os";

const PASOS = [
  {
    titulo: "Creas el cobro",
    linea: "Monto fijo y QR CoDi.",
    icono: "qr",
  },
  {
    titulo: "El cliente paga",
    linea: "Escanea el QR con CoDi.",
    icono: "banco",
  },
  {
    titulo: "Liberas el pedido",
    linea: "Solo si el pago cuadra.",
    icono: "ok",
  },
] as const;

const CASOS = [
  {
    titulo: "Creadores y cursos",
    beneficio: "Cobras el curso al verificar el pago.",
    visual: "curso",
  },
  {
    titulo: "Talleres y estudios",
    beneficio: "El anticipo queda en la bitácora.",
    visual: "taller",
  },
  {
    titulo: "Consultorios",
    beneficio: "Confirmas la cita al liberar.",
    visual: "cita",
  },
  {
    titulo: "Comercio local",
    beneficio: "Entregas cuando ves Liberado.",
    visual: "local",
  },
] as const;

export default function HomePage() {
  const instalacion = useQuery(api.publico.instalacion, hasConvexDeployment ? {} : "skip");
  const modo = instalacion?.modo ?? (hasConvexDeployment ? undefined : MODO_SIN_DEPLOYMENT);
  const aterrizo = useAterrizaje();

  return (
    <div className="min-h-screen bg-fondo text-ink">
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
        <div
          className={cn(
            "mx-auto flex w-full max-w-5xl items-center justify-between gap-1.5 rounded-full px-1.5 py-1.5 transition-[background-color,box-shadow,border-color,backdrop-filter] duration-300 sm:gap-2 sm:px-2.5",
            aterrizo
              ? "border border-line/80 bg-tarjeta/80 shadow-[0_12px_40px_-18px_rgba(12,20,26,0.45)] backdrop-blur-md"
              : "border border-transparent bg-transparent",
          )}
        >
          <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 pl-1.5">
            <Image
              src="/brand/payvro-isotipo-color.svg"
              alt="PAYVRO"
              width={28}
              height={28}
              className="size-7 shrink-0"
              priority
            />
            <span aria-hidden="true" className="font-display text-[12px] font-semibold tracking-[0.08em] text-ink sm:text-sm sm:tracking-[0.14em]">
              PAYVRO
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <TemaToggle />
            <EnlaceRepositorio />
            <EnlacePanel>Abrir panel</EnlacePanel>
          </div>
        </div>
      </header>

      <main>
        <section className="relative flex min-h-[100svh] flex-col">
          <div className="relative z-10 flex flex-1 flex-col items-center px-5 pt-28 pb-8 text-center sm:px-8">
            {modo === "demo" ? <Badge variant="demo">DEMO</Badge> : <span className="h-7" aria-hidden="true" />}
            <div className="flex flex-1 flex-col items-center justify-center">
              <h1 className="mt-5 max-w-[11em] font-display text-[clamp(2.65rem,6.4vw,6.15rem)] leading-[0.96] font-semibold tracking-[-0.045em] text-balance text-ink">
                Cobra y <em className="font-normal text-petroleo italic">libera</em>, sin comprobantes.
              </h1>
              <p className="mt-6 max-w-[34rem] text-base leading-relaxed text-pretty text-muted sm:text-lg">
                Pagos CoDi con QR de monto fijo, verificados directo en tu banco.
              </p>
              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
                <EnlacePanel grande>Abrir panel</EnlacePanel>
                <EnlaceRepositorio conTexto />
              </div>
            </div>
            <a
              href="#en-tu-celular"
              className="mt-10 inline-flex items-center gap-2 text-xs font-medium tracking-wide text-muted hover:text-ink"
            >
              Desliza para explorar
              <svg viewBox="0 0 24 24" className="payvro-flecha size-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </a>
          </div>
          <div className="relative h-[34vh] min-h-[200px] max-h-[380px]">
            <PaisajePayvro prefijo="hero" />
          </div>
        </section>

        <section id="en-tu-celular" aria-labelledby="titulo-celular" className="bg-tarjeta py-16 sm:py-24">
          <RevelarScroll className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-10 px-5 sm:px-8">
            <h2
              id="titulo-celular"
              className="max-w-2xl font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl"
            >
              Así se ve el cobro.
            </h2>
            <DemoFlujoLanding />
          </RevelarScroll>
        </section>

        <section id="demo-video" aria-labelledby="video-titulo" className="bg-fondo py-16 sm:py-24">
          <RevelarScroll className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 px-5 sm:px-8">
            <div className="max-w-2xl">
              <h2
                id="video-titulo"
                className="font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl"
              >
                Míralo en 15 segundos.
              </h2>
              <p className="mt-3 text-base text-muted">Del QR al pedido liberado.</p>
            </div>
            <div className="min-w-0 overflow-hidden rounded-[1.75rem] border border-line bg-tarjeta p-1.5 shadow-[0_24px_50px_-32px_rgba(12,20,26,0.45)] sm:p-2">
              <video
                controls
                playsInline
                preload="metadata"
                poster="/media/payvro-os-poster.png"
                src="/media/payvro-os-intro.mp4"
                aria-label="Recorrido de 15 segundos de PAYVRO"
                className="aspect-video w-full rounded-[1.25rem] bg-ink object-cover"
              />
            </div>
          </RevelarScroll>
        </section>

        <section id="como-funciona" className="bg-tarjeta py-16 sm:py-24">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
            <RevelarScroll className="mb-12 max-w-2xl">
              <h2 className="font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl">
                Cómo funciona en 3 pasos.
              </h2>
            </RevelarScroll>
            <ol className="relative grid gap-10 md:grid-cols-3 md:gap-8">
              <span
                aria-hidden="true"
                className="absolute top-7 bottom-7 left-7 w-px -translate-x-1/2 bg-line md:top-7 md:right-[16%] md:bottom-auto md:left-[16%] md:h-px md:w-auto md:translate-x-0"
              >
                <span className="payvro-recorre-y absolute left-1/2 size-2 -translate-x-1/2 rounded-full bg-petroleo md:hidden" />
                <span className="payvro-recorre absolute top-1/2 hidden size-2 -translate-y-1/2 rounded-full bg-petroleo md:block" />
              </span>
              {PASOS.map((paso, indice) => (
                <li key={paso.titulo} className="relative z-10 min-w-0">
                  <RevelarScroll retrasoMs={indice * 70} className="flex items-start gap-4 md:flex-col">
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-full border border-line bg-fondo text-petroleo">
                      <IconoPaso tipo={paso.icono} />
                    </span>
                    <div className="min-w-0 pt-1">
                      <h3 className="font-display text-xl font-semibold tracking-tight text-ink">{paso.titulo}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{paso.linea}</p>
                    </div>
                  </RevelarScroll>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="para-quien" className="bg-fondo py-16 sm:py-24">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
            <RevelarScroll className="mb-10 max-w-2xl">
              <h2 className="font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl">
                Para el día a día en México.
              </h2>
            </RevelarScroll>
            <div className="grid min-w-0 gap-5 sm:grid-cols-2">
              {CASOS.map((caso, indice) => (
                <article key={caso.titulo} className="min-w-0">
                  <RevelarScroll
                    retrasoMs={indice * 60}
                    className="flex h-full flex-col gap-4 overflow-hidden rounded-3xl border border-line bg-tarjeta p-4"
                  >
                    <div className="overflow-hidden rounded-2xl bg-fondo px-3 py-2">
                      <VisualCaso tipo={caso.visual} />
                    </div>
                    <div className="px-1 pb-1">
                      <h3 className="font-display text-xl font-semibold tracking-tight text-ink">{caso.titulo}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{caso.beneficio}</p>
                    </div>
                  </RevelarScroll>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-tarjeta py-16 sm:py-20">
          <RevelarScroll className="mx-auto flex w-full max-w-3xl flex-col items-center gap-6 px-5 text-center sm:px-8">
            <h2 className="font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl">
              Crea un cobro y míralo pasar a Liberado.
            </h2>
            <EnlacePanel grande>Abrir panel</EnlacePanel>
          </RevelarScroll>
        </section>
      </main>

      <footer className="border-t border-line bg-fondo py-10 text-center">
        <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 px-5 sm:px-8">
          <p className="font-display text-sm font-semibold tracking-[0.14em] text-ink">PAYVRO · Hecho en México</p>
          <p className="max-w-md text-xs leading-relaxed text-muted">
            Proyecto independiente. No afiliado ni respaldado por Banco de México, CoDi® ni Pey.
          </p>
        </div>
      </footer>
    </div>
  );
}

function useAterrizaje() {
  const [aterrizo, setAterrizo] = useState(false);

  useEffect(() => {
    const alScroll = () => setAterrizo(window.scrollY > 12);
    alScroll();
    window.addEventListener("scroll", alScroll, { passive: true });
    return () => window.removeEventListener("scroll", alScroll);
  }, []);

  return aterrizo;
}

function EnlacePanel({ children, grande = false }: { children: string; grande?: boolean }) {
  return (
    <Link
      href="/panel"
      className={cn(
        "payvro-btn inline-flex shrink-0 items-center justify-center rounded-full bg-boton font-semibold whitespace-nowrap text-sobre-boton hover:bg-boton-hover",
        grande ? "min-h-12 px-7 text-base" : "min-h-11 px-2.5 text-xs sm:px-4 sm:text-sm",
      )}
    >
      {children}
    </Link>
  );
}

function EnlaceRepositorio({ conTexto = false }: { conTexto?: boolean }) {
  return (
    <a
      href={REPOSITORIO}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={conTexto ? undefined : "Ver repositorio"}
      className={cn(
        "payvro-btn inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-line bg-tarjeta font-semibold text-ink shadow-[0_1px_0_rgba(255,255,255,0.45)_inset,0_10px_24px_-16px_rgba(12,20,26,0.55)] hover:border-petroleo",
        conTexto ? "px-5 text-sm" : "px-2.5",
      )}
    >
      <MarcaGitHub />
      {conTexto ? <span>Ver repositorio</span> : null}
      <span aria-hidden="true">★</span>
    </a>
  );
}

function MarcaGitHub() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden="true" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

function IconoPaso({ tipo }: { tipo: (typeof PASOS)[number]["icono"] }) {
  if (tipo === "banco") {
    return (
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
        <path d="M6 13h20M8 13v9M13 13v9M19 13v9M24 13v9M6 22h20M7 26h18M16 6l11 7H5l11-7Z" />
      </svg>
    );
  }
  if (tipo === "ok") {
    return (
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="16" cy="16" r="9" />
        <path d="m12 16.5 3 3 5.5-6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true" fill="currentColor">
      <path d="M8 8h6v2H10v4H8V8Zm10 0h6v6h-2v-4h-4V8ZM8 18h2v4h4v2H8v-6Zm14 4v-4h2v6h-6v-2h4Z" />
      <path d="M13 13h2v2h-2v-2Zm4 0h2v2h-2v-2Zm-4 4h2v2h-2v-2Zm4 0h2v2h-2v-2Z" />
    </svg>
  );
}

function VisualCaso({ tipo }: { tipo: (typeof CASOS)[number]["visual"] }) {
  if (tipo === "curso") {
    return (
      <svg viewBox="0 0 160 72" className="h-16 w-full" aria-hidden="true">
        <rect x="28" y="10" width="104" height="52" rx="8" fill="var(--tarjeta)" stroke="var(--line)" />
        <polygon points="74,28 74,48 92,38" fill="var(--petroleo)" />
        <rect x="40" y="52" width="80" height="4" rx="2" fill="var(--line)" />
        <rect x="40" y="52" width="80" height="4" rx="2" fill="var(--codi)" className="payvro-barra" />
      </svg>
    );
  }
  if (tipo === "taller") {
    return (
      <svg viewBox="0 0 160 72" className="h-16 w-full" aria-hidden="true" fill="none">
        <path d="M28 50C52 16 92 62 132 22" stroke="var(--line)" strokeWidth="3" strokeLinecap="round" />
        <path
          d="M28 50C52 16 92 62 132 22"
          stroke="var(--petroleo)"
          strokeWidth="3"
          strokeLinecap="round"
          className="payvro-trazo"
        />
        <circle cx="132" cy="22" r="4" fill="var(--orange)" />
      </svg>
    );
  }
  if (tipo === "cita") {
    return (
      <svg viewBox="0 0 160 72" className="h-16 w-full" aria-hidden="true">
        <rect x="54" y="12" width="52" height="48" rx="8" fill="var(--tarjeta)" stroke="var(--line)" />
        <path d="M54 26h52" stroke="var(--line)" />
        <circle cx="68" cy="36" r="2.2" fill="var(--muted)" />
        <circle cx="80" cy="36" r="2.2" fill="var(--muted)" />
        <circle cx="92" cy="36" r="2.2" fill="var(--muted)" />
        <circle cx="68" cy="48" r="2.2" fill="var(--muted)" />
        <circle cx="92" cy="48" r="2.2" fill="var(--muted)" />
        <path d="M74 44l5 5 11-12" fill="none" stroke="var(--codi)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="payvro-check" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 72" className="h-16 w-full" aria-hidden="true">
      <path d="M36 34h88l-8 10H44Z" fill="var(--petroleo)" />
      <rect x="52" y="44" width="56" height="18" rx="2" fill="var(--tarjeta)" stroke="var(--line)" />
      <rect x="74" y="48" width="12" height="14" rx="1" fill="var(--codi)" className="payvro-isotipo-pulso" />
    </svg>
  );
}
