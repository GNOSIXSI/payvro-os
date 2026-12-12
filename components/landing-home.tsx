"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { ComparacionTelefonos } from "@/components/comparacion-telefonos";
import { FlujoPasosLanding } from "@/components/flujo-pasos-landing";
import { RevelarScroll } from "@/components/revelar-scroll";
import { TemaToggle } from "@/components/tema-toggle";
import { Badge } from "@/components/ui/badge";
import { api } from "@/convex/_generated/api";
import { MODO_SIN_DEPLOYMENT } from "@/lib/modo";
import { PREGUNTAS } from "@/lib/seo";
import { cn } from "@/lib/utils";

const hasConvexDeployment = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);
const REPOSITORIO = "https://github.com/GNOSIXSI/payvro-os";

const CASOS = [
  {
    titulo: "Consultorios y especialistas",
    paraQuien: "Médicos, dentistas, psicólogos y asesores",
    beneficio: "Cobras consultas, sesiones y honorarios confirmados en recepción sin revisar transferencias.",
    foto: "/brand/caso-consultores.jpg",
    alt: "Escritorio de recepción de consultorio moderno en México con celular en soporte",
  },
  {
    titulo: "Estudios y creadores",
    paraQuien: "Cursos, agencias, arquitectura y diseño",
    beneficio: "Cobras inscripciones o anticipos de proyecto y liberas el lugar solo cuando el banco confirma.",
    foto: "/brand/caso-estudios.jpg",
    alt: "Estudio creativo independiente en México con computadora y mesa de madera",
  },
  {
    titulo: "Talleres y comercio local",
    paraQuien: "Mostradores, cafeterías, talleres y entregas",
    beneficio: "Entregas en caja o envío local en cuanto la pantalla marca Liberado, directo a tu cuenta.",
    foto: "/brand/caso-talleres.jpg",
    alt: "Taller artesanal mexicano entregando pedido en mostrador tras cobro con celular",
  },
] as const;

export function LandingHome() {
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
              ? "border border-line/80 bg-tarjeta/88 shadow-[0_12px_40px_-18px_rgba(12,20,26,0.28)] backdrop-blur-md"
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
            <span
              aria-hidden="true"
              className="font-display text-[12px] font-semibold tracking-[0.08em] text-ink sm:text-sm sm:tracking-[0.14em]"
            >
              PAYVRO
            </span>
          </Link>
          <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
            <a href="#producto" className="rounded-full px-3.5 py-2 text-xs font-semibold text-ink/80 transition-colors hover:bg-ink/5 hover:text-ink">
              Producto
            </a>
            <a href="#por-que-codi" className="rounded-full px-3.5 py-2 text-xs font-semibold text-ink/80 transition-colors hover:bg-ink/5 hover:text-ink">
              Por qué CoDi
            </a>
            <a href="#demo-video" className="rounded-full px-3.5 py-2 text-xs font-semibold text-ink/80 transition-colors hover:bg-ink/5 hover:text-ink">
              Video
            </a>
            <a href="#como-funciona" className="rounded-full px-3.5 py-2 text-xs font-semibold text-ink/80 transition-colors hover:bg-ink/5 hover:text-ink">
              Cómo funciona
            </a>
            <a href="#para-quien" className="rounded-full px-3.5 py-2 text-xs font-semibold text-ink/80 transition-colors hover:bg-ink/5 hover:text-ink">
              Casos
            </a>
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <TemaToggle />
            <EnlaceRepositorio />
            <EnlacePanel>Entrar</EnlacePanel>
          </div>
        </div>
      </header>

      <main>
        <section className="relative flex min-h-[100svh] flex-col overflow-hidden bg-fondo">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <div className="payvro-hero-respira relative size-full">
              <Image
                src="/brand/payvro-hero-paisaje.jpg"
                alt=""
                fill
                priority
                sizes="100vw"
                className="object-cover object-bottom opacity-95 transition-opacity duration-700 dark:opacity-30 dark:brightness-75"
              />
            </div>
            <div className="absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-fondo via-fondo/88 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-tarjeta/45 to-transparent dark:from-fondo/90" />
          </div>
          <div className="relative z-10 flex flex-1 flex-col items-center px-5 pt-28 pb-16 text-center sm:px-8 sm:pt-32">
            <div className="payvro-hero-sube" style={{ animationDelay: "40ms" }}>
              {modo === "demo" ? <Badge variant="demo">DEMO</Badge> : <span className="block h-7" aria-hidden="true" />}
            </div>
            <div className="flex flex-1 flex-col items-center justify-start pt-6 sm:pt-10">
              <h1
                className="payvro-hero-sube mt-2 max-w-[11em] font-display text-[clamp(2.65rem,6.3vw,5.9rem)] leading-[0.96] font-semibold tracking-[-0.045em] text-balance text-ink"
                style={{ animationDelay: "120ms" }}
              >
                Cobra y <em className="font-normal text-petroleo italic">libera</em>, sin comprobantes.
              </h1>
              <p
                className="payvro-hero-sube mt-5 max-w-[33rem] text-base leading-relaxed text-pretty text-muted sm:text-lg"
                style={{ animationDelay: "210ms" }}
              >
                Genera un QR CoDi desde tu navegador y recibe dinero confirmado directo en tu banco
              </p>
              <div
                className="payvro-hero-sube mt-8 flex flex-col items-center gap-3 sm:flex-row"
                style={{ animationDelay: "300ms" }}
              >
                <CtaPrincipal modo={modo} />
                <EnlaceRepositorio conTexto />
              </div>
            </div>
            <a
              href="#producto"
              className="payvro-hero-sube mt-auto inline-flex items-center gap-2 rounded-full border border-line/70 bg-tarjeta/80 px-4 py-2 text-xs font-semibold tracking-wide text-ink shadow-xs backdrop-blur-md transition-colors hover:bg-tarjeta"
              style={{ animationDelay: "400ms" }}
            >
              Desliza para explorar
              <svg
                viewBox="0 0 24 24"
                className="payvro-flecha size-4"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </a>
          </div>
        </section>

        <section id="producto" aria-labelledby="titulo-producto" className="bg-tarjeta py-16 sm:py-24">
          <RevelarScroll className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-10 px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold tracking-wider text-petroleo uppercase">
                Producto
              </p>
              <h2
                id="titulo-producto"
                className="mt-2 font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl"
              >
                Deja de revisar capturas a mano.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                Compara cobrar pidiendo comprobantes por chat contra cobrar con un QR CoDi confirmado directo en tu banco.
              </p>
            </div>
            <ComparacionTelefonos />
          </RevelarScroll>
        </section>

        <section id="por-que-codi" aria-labelledby="titulo-codi" className="bg-fondo py-16 sm:py-24">
          <RevelarScroll className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-10 px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold tracking-wider text-petroleo uppercase">
                Exclusivo para México · CoDi Banxico
              </p>
              <h2
                id="titulo-codi"
                className="mt-2 font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl"
              >
                ¿Sigues pagando pasarelas como Stripe o PayPal?
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                En México existe CoDi del Banco de México: el dinero cae directo a tu cuenta bancaria en segundos, sin
                intermediarios ni comisiones por tarjeta.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="flex flex-col gap-4 rounded-3xl border border-line bg-tarjeta p-6 sm:p-8">
                <p className="font-mono text-xs font-semibold tracking-wider text-muted uppercase">
                  Pasarelas tradicionales
                </p>
                <h3 className="font-display text-2xl font-semibold tracking-tight text-ink">
                  Stripe, PayPal y terminales
                </h3>
                <ul className="mt-2 flex flex-col gap-3 text-sm text-muted">
                  <li className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="mt-0.5 text-rose-600 dark:text-rose-400">✕</span>
                    <span>Descuentan comisiones en cada cobro que recibes.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="mt-0.5 text-rose-600 dark:text-rose-400">✕</span>
                    <span>Retienen tu dinero días antes de depositarlo a tu banco.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="mt-0.5 text-rose-600 dark:text-rose-400">✕</span>
                    <span>Exponen tus ventas a contracargos y bloqueos de cuenta.</span>
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-4 rounded-3xl border border-petroleo/50 bg-tarjeta p-6 shadow-[0_24px_60px_-34px_rgba(7,107,118,0.28)] sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-xs font-semibold tracking-wider text-petroleo uppercase dark:text-[#7BF4EF]">
                    Infraestructura Banco de México
                  </p>
                  <span className="rounded-full bg-codi/15 px-3 py-1 text-xs font-semibold text-[#147A40] dark:text-[#4ADE80]">
                    Solo México
                  </span>
                </div>
                <h3 className="font-display text-2xl font-semibold tracking-tight text-ink">
                  PAYVRO + CoDi directo a tu cuenta
                </h3>
                <ul className="mt-2 flex flex-col gap-3 text-sm text-ink">
                  <li className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="mt-0.5 font-bold text-[#147A40] dark:text-[#4ADE80]">✓</span>
                    <span>
                      <strong>Sin comisiones de pasarela ni tarifas por tarjeta</strong> en cobros CoDi (límites según tu
                      banco y MTU, hasta $50,000 MXN en PAYVRO).
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="mt-0.5 font-bold text-[#147A40] dark:text-[#4ADE80]">✓</span>
                    <span>El pago llega directo a tu cuenta bancaria en segundos, 24/7.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="mt-0.5 font-bold text-[#147A40] dark:text-[#4ADE80]">✓</span>
                    <span>Sin contracargos de tarjeta y con verificación automática por folio.</span>
                  </li>
                </ul>
              </div>
            </div>
          </RevelarScroll>
        </section>

        <section id="demo-video" aria-labelledby="video-titulo" className="bg-tarjeta py-16 sm:py-24">
          <RevelarScroll className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold tracking-wider text-petroleo uppercase">
                Recorrido real
              </p>
              <h2
                id="video-titulo"
                className="mt-2 font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl"
              >
                Míralo en 30 segundos.
              </h2>
              <p className="mt-2 text-base text-muted">Del QR al pedido liberado, con panel en vivo y recibo PDF.</p>
            </div>
            <div className="min-w-0 overflow-hidden rounded-[1.75rem] border border-line bg-fondo p-1.5 shadow-[0_24px_50px_-32px_rgba(12,20,26,0.35)] sm:p-2">
              <video
                controls
                playsInline
                loop
                preload="metadata"
                poster="/media/payvro-os-poster.png"
                src="/media/payvro-os-intro.mp4"
                aria-label="Recorrido de 30 segundos de PAYVRO"
                className="aspect-video w-full rounded-[1.25rem] bg-ink object-cover"
              />
            </div>
          </RevelarScroll>
        </section>

        <section id="como-funciona" className="bg-fondo py-16 sm:py-24">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
            <RevelarScroll className="mb-12 max-w-2xl">
              <p className="font-mono text-xs font-semibold tracking-wider text-petroleo uppercase">
                Flujo conectado
              </p>
              <h2 className="mt-2 font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl">
                Cómo funciona en 3 pasos.
              </h2>
              <p className="mt-3 text-base text-muted">
                Un solo recorrido del QR a tu recibo confirmado, sin instalar terminales.
              </p>
            </RevelarScroll>
            <FlujoPasosLanding />
          </div>
        </section>

        <section id="para-quien" className="bg-tarjeta py-16 sm:py-24">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
            <RevelarScroll className="mb-10 max-w-2xl">
              <p className="font-mono text-xs font-semibold tracking-wider text-petroleo uppercase">
                Negocios reales
              </p>
              <h2 className="mt-2 font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl">
                Para el día a día en México.
              </h2>
              <p className="mt-3 text-base text-muted">
                Pensado para quienes cobran por servicio, cita o pedido y quieren confirmar el depósito al momento.
              </p>
            </RevelarScroll>
            <div className="grid min-w-0 gap-6 md:grid-cols-3">
              {CASOS.map((caso, indice) => (
                <article key={caso.titulo} className="group min-w-0">
                  <RevelarScroll
                    retrasoMs={indice * 70}
                    className="flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-fondo transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-petroleo/50"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-tarjeta">
                      <Image
                        src={caso.foto}
                        alt={caso.alt}
                        fill
                        loading="eager"
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-6">
                      <p className="font-mono text-[11px] font-semibold tracking-wide text-petroleo uppercase dark:text-[#7BF4EF]">
                        {caso.paraQuien}
                      </p>
                      <h3 className="font-display text-xl font-semibold tracking-tight text-ink">{caso.titulo}</h3>
                      <p className="text-sm leading-relaxed text-muted">{caso.beneficio}</p>
                    </div>
                  </RevelarScroll>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="preguntas" aria-labelledby="titulo-preguntas" className="bg-fondo py-16 sm:py-24">
          <div className="mx-auto w-full max-w-3xl min-w-0 px-5 sm:px-8">
            <RevelarScroll className="max-w-2xl">
              <p className="font-mono text-xs font-semibold tracking-wider text-petroleo uppercase">
                Preguntas
              </p>
              <h2
                id="titulo-preguntas"
                className="mt-2 font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl"
              >
                Preguntas frecuentes.
              </h2>
            </RevelarScroll>
            <div className="mt-8 flex min-w-0 flex-col gap-4">
              {PREGUNTAS.map((item) => (
                <article key={item.pregunta} className="min-w-0 rounded-3xl border border-line bg-tarjeta px-5 py-5 sm:px-6">
                  <h3 className="font-display text-lg font-semibold tracking-tight text-balance text-ink">
                    {item.pregunta}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-pretty text-muted">{item.respuesta}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-line bg-fondo py-16 sm:py-22">
          <RevelarScroll className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-5 text-center sm:px-8">
            <h2 className="font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl">
              Empieza a cobrar hoy.
            </h2>
            <p className="max-w-md text-base leading-relaxed text-muted">
              Crea tu cuenta o instálalo en tu servidor.
            </p>
            <div className="mt-1 flex flex-col items-center gap-3 sm:flex-row">
              <CtaPrincipal modo={modo} />
              <EnlaceRepositorio conTexto />
            </div>
          </RevelarScroll>
        </section>
      </main>

      <footer className="border-t border-line bg-tarjeta py-10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              <Image
                src="/brand/payvro-isotipo-color.svg"
                alt=""
                aria-hidden="true"
                width={22}
                height={22}
                className="size-[22px] shrink-0"
              />
              <span className="font-display text-sm font-semibold tracking-[0.14em] text-ink">
                PAYVRO · Hecho en México
              </span>
              <span aria-hidden="true" className="text-line">·</span>
              <a
                href="https://gnosix.io"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold tracking-wide text-muted transition-colors hover:text-ink"
              >
                Powered by <span className="text-ink">GNOSIX</span>
              </a>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-muted">
              <a href="#producto" className="hover:text-ink">Producto</a>
              <a href="#por-que-codi" className="hover:text-ink">Por qué CoDi</a>
              <a href="#demo-video" className="hover:text-ink">Video</a>
              <a href="#preguntas" className="hover:text-ink">Preguntas</a>
              <a href={REPOSITORIO} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                GitHub
              </a>
            </div>
          </div>
          <p className="border-t border-line/70 pt-5 text-center text-xs leading-relaxed text-muted sm:text-left">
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

function CtaPrincipal({ modo }: { modo: "demo" | "live" | undefined }) {
  if (modo !== "demo" && modo !== "live") {
    return <span className="inline-flex min-h-12 min-w-44" aria-hidden="true" />;
  }
  return <EnlacePanel grande>{modo === "demo" ? "Probar demo en vivo" : "Entrar al panel"}</EnlacePanel>;
}

function EnlacePanel({ children, grande = false }: { children: string; grande?: boolean }) {
  return (
    <Link
      href="/panel"
      className={cn(
        "payvro-btn inline-flex shrink-0 items-center justify-center rounded-full bg-boton font-semibold whitespace-nowrap text-sobre-boton hover:bg-boton-hover",
        grande ? "min-h-12 px-7 text-base" : "min-h-11 px-3 text-xs sm:px-4 sm:text-sm",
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
        "payvro-btn inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-line bg-tarjeta font-semibold text-ink shadow-[0_1px_0_rgba(255,255,255,0.45)_inset,0_10px_24px_-16px_rgba(12,20,26,0.35)] hover:border-petroleo",
        conTexto ? "min-h-12 px-6 text-sm" : "px-2.5",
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
