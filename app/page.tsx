"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "convex/react";
import { DemoFlujoLanding } from "@/components/demo-flujo-landing";
import { PaisajePayvro } from "@/components/paisaje-payvro";
import { RevelarScroll } from "@/components/revelar-scroll";
import { Badge } from "@/components/ui/badge";
import { api } from "@/convex/_generated/api";
import { MODO_SIN_DEPLOYMENT } from "@/lib/modo";

const hasConvexDeployment = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);
const REPOSITORIO = "https://github.com/GNOSIXSI/payvro-os";

const PASOS_FLUJO = [
  {
    numero: "01",
    titulo: "Creas un cobro con monto fijo",
    descripcion:
      "Escribes concepto e importe desde tu panel. PAYVRO genera un link y un QR CoDi único para ese pedido.",
    detalle: "Monto exacto · Folio automático",
  },
  {
    numero: "02",
    titulo: "Tu cliente escanea y PAYVRO verifica",
    descripcion:
      "Paga con CoDi desde su app bancaria. El servidor consulta api.pey.mx con tu llave y valida monto, método y cuenta.",
    detalle: "Consulta autenticada · Sin capturas",
  },
  {
    numero: "03",
    titulo: "Se libera una sola vez con bitácora",
    descripcion:
      "Solo un pago exacto pasa a Liberado y queda en bitácora inmutable. Cualquier pago raro se detiene En revisión.",
    detalle: "Una sola liberación por cobro",
  },
] as const;

const CASOS_USO = [
  {
    titulo: "Tortillería de barrio",
    descripcion: "Muestras el QR en el mostrador. Entregas cuando el panel marca Liberado, sin pedir foto del recibo.",
    etiqueta: "Mostrador",
    monto: "$48.00 MXN",
    estado: "Liberado",
    chipClase: "bg-petroleo text-white",
  },
  {
    titulo: "Pastelería por encargo",
    descripcion: "Mandas el link del pedido. El pago se confirma en el banco, no con una captura reenviada.",
    etiqueta: "Pedido",
    monto: "$450.00 MXN",
    estado: "Pago verificado",
    chipClase: "bg-[#D6F2F0] text-[#04575F]",
  },
  {
    titulo: "Consultorio de barrio",
    descripcion: "Apartas la hora cuando el cobro queda liberado, con folio para tu propia bitácora.",
    etiqueta: "Consulta",
    monto: "$800.00 MXN",
    estado: "Liberado",
    chipClase: "bg-petroleo text-white",
  },
  {
    titulo: "Taller de barrio",
    descripcion: "El anticipo y la liquidación son cobros distintos. Cada uno deja su propio rastro de solo lectura.",
    etiqueta: "Anticipo",
    monto: "$1,200.00 MXN",
    estado: "Bitácora lista",
    chipClase: "bg-tint text-ink",
  },
] as const;

const PILARES = [
  {
    titulo: "Directo a tu cuenta bancaria",
    descripcion:
      "Usas tu propia cuenta y tu propia llave de api.pey.mx. PAYVRO no recibe, intermedia ni custodia tus fondos.",
  },
  {
    titulo: "Sin comprobantes",
    descripcion:
      "Ni capturas ni páginas de retorno cuentan como pago. El motor valida monto, método CoDi y cuenta destino.",
  },
  {
    titulo: "Bitácora y cuarentena",
    descripcion:
      "Cada transición queda en historial de solo lectura. Un pago fuera de regla se aísla En revisión, sin liberarse.",
  },
  {
    titulo: "Código disponible",
    descripcion: "Licencia FSL-1.1-ALv2. Una instalación por negocio: tú controlas tus credenciales y tu historial.",
  },
] as const;

const ENLACES = [
  { href: "#como-funciona", etiqueta: "Cómo funciona" },
  { href: "#en-tu-celular", etiqueta: "En tu celular" },
  { href: "#para-quien", etiqueta: "Para tu negocio" },
] as const;

export default function HomePage() {
  const instalacion = useQuery(api.publico.instalacion, hasConvexDeployment ? {} : "skip");
  const modo = instalacion?.modo ?? (hasConvexDeployment ? undefined : MODO_SIN_DEPLOYMENT);

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-ink">
      <header className="sticky top-0 z-40 border-b border-ink/8 bg-[#F7F5F0]/90 backdrop-blur-md">
        <div className="relative mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-8">
          <Link href="/" className="inline-flex min-h-11 shrink-0 items-center">
            <Image
              src="/brand/payvro-logo-claro.svg"
              alt="PAYVRO"
              width={144}
              height={29}
              className="h-6 w-auto sm:h-[29px]"
              priority
            />
          </Link>

          <nav
            aria-label="Navegación principal"
            className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 xl:flex"
          >
            {ENLACES.map((enlace) => (
              <a
                key={enlace.href}
                href={enlace.href}
                className="inline-flex min-h-11 items-center rounded-full px-3 text-[13px] font-medium text-ink/70 hover:text-ink"
              >
                {enlace.etiqueta}
              </a>
            ))}
            <a
              href={REPOSITORIO}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-full px-3 text-[13px] font-medium text-ink/70 hover:text-ink"
            >
              GitHub
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={REPOSITORIO}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden min-h-11 items-center gap-1.5 rounded-full border border-ink/12 bg-white/50 px-3 text-xs font-semibold text-ink/80 hover:border-ink/30 hover:text-ink md:inline-flex"
            >
              <span aria-hidden="true">★</span>
              GitHub
            </a>
            {modo === "demo" ? <Badge variant="demo">DEMO</Badge> : null}
            <Link
              href="/panel"
              className="payvro-btn inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-3.5 text-sm font-semibold whitespace-nowrap text-[#F7F5F0] hover:bg-petroleo sm:px-4"
            >
              Abrir panel
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative grid min-h-[calc(100svh-4rem)] grid-rows-[55fr_45fr]">
          <div className="relative z-10 flex h-full flex-col items-center px-5 pt-4 pb-2 text-center sm:px-8">
            <svg
              aria-hidden="true"
              viewBox="0 0 120 48"
              className="pointer-events-none absolute top-3 right-4 h-7 w-16 text-ink/35 sm:top-6 sm:right-[8%] sm:h-10 sm:w-24"
            >
              <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M8 30c10-9 16-9 26 0" />
                <path d="M46 18c9-8 15-8 24 0" />
                <path d="M84 28c7-6 12-6 20 0" />
              </g>
            </svg>

            <div className="flex flex-1 flex-col items-center justify-center">
              <h1 className="max-w-[11em] font-display text-[clamp(2.65rem,6.4vw,6.15rem)] leading-[0.96] font-semibold tracking-[-0.045em] text-balance text-ink">
                Cobra y <em className="italic font-normal text-petroleo">libera</em>, sin comprobantes.
              </h1>
              <p className="mt-6 max-w-[38rem] text-base leading-relaxed text-pretty text-muted sm:text-lg">
                Pagos CoDi con QR de monto fijo verificados directo en tu banco. Sin capturas falsas, sin esperas, sin
                ruido.
              </p>
              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:gap-6">
                <Link
                  href="/panel"
                  className="payvro-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-7 text-base font-semibold text-[#F7F5F0] hover:bg-petroleo"
                >
                  Ir al panel
                  <span aria-hidden="true">→</span>
                </Link>
                <a
                  href={REPOSITORIO}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center gap-1.5 text-sm font-medium text-ink/75 hover:text-ink"
                >
                  <span aria-hidden="true">★</span>
                  Ver repositorio en GitHub
                </a>
              </div>
            </div>
            <a
              href="#en-tu-celular"
              className="mt-4 text-xs font-medium tracking-wide text-ink/50 hover:text-ink"
            >
              Desliza para explorar <span aria-hidden="true">↓</span>
            </a>
          </div>

          <div className="relative min-h-0">
            <div className="pointer-events-none absolute inset-0">
              <PaisajePayvro prefijo="hero" />
            </div>
          </div>
        </section>

        <section id="en-tu-celular" aria-labelledby="titulo-celular" className="border-t border-ink/8 bg-white py-16 sm:py-24">
          <RevelarScroll className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-10 px-5 sm:px-8">
            <div className="max-w-2xl">
              <h2
                id="titulo-celular"
                className="font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl"
              >
                En el mostrador y en el celular.
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-muted">
                Tú confirmas el cobro. Quien paga ve el QR de monto fijo y el resultado, sin mandar capturas.
              </p>
            </div>
            <DemoFlujoLanding />
          </RevelarScroll>
        </section>

        <section id="demo-video" aria-labelledby="video-titulo" className="bg-[#F7F5F0] py-16 sm:py-24">
          <RevelarScroll className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 px-5 sm:px-8">
            <div className="max-w-2xl">
              <h2
                id="video-titulo"
                className="font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl"
              >
                Míralo en 15 segundos.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                De la intención de cobro al QR CoDi verificado en api.pey.mx y liberado en bitácora.
              </p>
            </div>
            <div className="min-w-0 overflow-hidden rounded-[1.75rem] bg-ink p-2 shadow-[0_28px_60px_-32px_rgba(20,43,59,0.55)] sm:p-3">
              <div className="flex items-center justify-between px-3 pt-1 pb-2.5 text-xs text-[#F7F5F0]/70">
                <span className="font-mono text-[11px] tracking-wide">PAYVRO OS</span>
                <span className="font-mono text-[11px]">0:15</span>
              </div>
              <video
                controls
                playsInline
                preload="metadata"
                poster="/media/payvro-os-poster.png"
                src="/media/payvro-os-intro.mp4"
                aria-label="Recorrido de 15 segundos de PAYVRO OS"
                className="aspect-video w-full rounded-2xl bg-ink object-cover"
              />
            </div>
          </RevelarScroll>
        </section>

        <section id="como-funciona" className="border-y border-ink/8 bg-white py-16 sm:py-24">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
            <RevelarScroll className="mb-10 max-w-2xl">
              <h2 className="font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl">
                Cómo funciona en 3 pasos.
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-muted">
                Cobrar con CoDi, tan claro como recibir el pago en mano, verificado en el servidor.
              </p>
            </RevelarScroll>
            <ol className="grid min-w-0 gap-5 md:grid-cols-3">
              {PASOS_FLUJO.map((paso, indice) => (
                <li key={paso.numero} className="min-w-0">
                  <RevelarScroll
                    retrasoMs={indice * 70}
                    className="flex h-full flex-col gap-4 rounded-3xl border border-ink/10 bg-[#F7F5F0] p-6"
                  >
                    <span className="font-display text-4xl font-semibold tracking-[-0.04em] text-petroleo">
                      {paso.numero}
                    </span>
                    <h3 className="font-display text-xl font-semibold tracking-tight text-ink">{paso.titulo}</h3>
                    <p className="text-base leading-relaxed text-muted">{paso.descripcion}</p>
                    <p className="mt-auto border-t border-ink/10 pt-3 font-mono text-xs font-semibold text-petroleo">
                      {paso.detalle}
                    </p>
                  </RevelarScroll>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="para-quien" className="bg-[#F7F5F0] py-16 sm:py-24">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
            <RevelarScroll className="mb-10 max-w-2xl">
              <h2 className="font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl">
                Para el día a día en México.
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-muted">
                Mostrador, encargo, consulta o taller: confirmas el pago antes de entregar.
              </p>
            </RevelarScroll>
            <div className="grid min-w-0 gap-5 md:grid-cols-2">
              {CASOS_USO.map((caso, indice) => (
                <article key={caso.titulo} className="min-w-0">
                  <RevelarScroll
                    retrasoMs={indice * 60}
                    className="flex h-full flex-col gap-4 rounded-3xl border border-ink/10 bg-white p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F7F5F0] px-4 py-3">
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold text-muted">{caso.etiqueta}</span>
                        <span className="font-display text-lg font-semibold text-ink tabular-nums">{caso.monto}</span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${caso.chipClase}`}
                      >
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                        {caso.estado}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-semibold tracking-tight text-ink">{caso.titulo}</h3>
                    <p className="text-base leading-relaxed text-muted">{caso.descripcion}</p>
                  </RevelarScroll>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="arquitectura" className="border-y border-ink/8 bg-white py-16 sm:py-24">
          <RevelarScroll className="mx-auto w-full max-w-6xl px-5 sm:px-8">
            <div className="flex flex-col gap-6 border-b border-ink/10 pb-8 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <h2 className="font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl">
                  El núcleo, en tu instalación.
                </h2>
                <p className="mt-3 text-lg leading-relaxed text-muted">
                  Las reglas viven en el servidor. El código está disponible para que lo corras tú.
                </p>
              </div>
              <a
                href={REPOSITORIO}
                target="_blank"
                rel="noopener noreferrer"
                className="payvro-btn inline-flex min-h-12 w-fit items-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold text-ink hover:border-ink"
              >
                <span aria-hidden="true">★</span>
                GitHub
              </a>
            </div>
            <div className="mt-8 grid min-w-0 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {PILARES.map((pilar) => (
                <article key={pilar.titulo} className="min-w-0">
                  <h3 className="font-display text-lg font-semibold tracking-tight text-ink">{pilar.titulo}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{pilar.descripcion}</p>
                </article>
              ))}
            </div>
            <p className="mt-10 max-w-3xl text-sm leading-relaxed text-ink/80">
              El modo de práctica y el modo LIVE comparten el mismo motor de estados, verificación y bitácora. Puedes
              recorrer el flujo de prueba sin mover dinero real antes de conectar tu llave de{" "}
              <span className="font-mono font-semibold">api.pey.mx</span>.
            </p>
          </RevelarScroll>
        </section>

        <section className="bg-[#F7F5F0] py-16 sm:py-20">
          <RevelarScroll className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-5 text-center sm:px-8">
            <h2 className="font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl">
              Crea un cobro y míralo pasar a Liberado.
            </h2>
            <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Abre el panel, genera tu primer cobro CoDi y revisa cada paso en la bitácora.
            </p>
            <div className="mt-1 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
              <Link
                href="/panel"
                className="payvro-btn inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-7 text-base font-semibold text-[#F7F5F0] hover:bg-petroleo"
              >
                Probar en el panel
              </Link>
              <a
                href={REPOSITORIO}
                target="_blank"
                rel="noopener noreferrer"
                className="payvro-btn inline-flex min-h-12 items-center justify-center rounded-full border border-ink/15 bg-white px-6 text-base font-semibold text-ink hover:border-ink"
              >
                Ver código en GitHub
              </a>
            </div>
          </RevelarScroll>
        </section>
      </main>

      <footer className="border-t border-ink/8 bg-[#F7F5F0] py-12 text-center">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 px-5 sm:px-8">
          <Image
            src="/brand/payvro-logo-claro.svg"
            alt=""
            aria-hidden="true"
            width={132}
            height={27}
            className="h-[27px] w-auto"
          />
          <p className="font-display text-lg font-semibold text-ink">De la intención a la venta verificada.</p>
          <p className="text-sm text-muted">PAYVRO OS · Código disponible bajo licencia FSL-1.1-ALv2 · Hecho en México.</p>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm font-semibold text-petroleo">
            <Link href="/panel" className="inline-flex min-h-11 items-center hover:underline">
              Panel de cobros
            </Link>
            <a
              href={REPOSITORIO}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center hover:underline"
            >
              GitHub
            </a>
          </div>
          <p className="mt-3 max-w-2xl border-t border-ink/10 pt-5 text-xs leading-relaxed text-muted">
            PAYVRO OS es un proyecto de software independiente. No está afiliado, respaldado ni patrocinado por Pey® ni
            CoDi®. El dinero fluye directo entre cuentas bancarias; PAYVRO no recibe, intermedia ni custodia fondos.
          </p>
        </div>
      </footer>
    </div>
  );
}
