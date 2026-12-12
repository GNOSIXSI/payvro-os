"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "convex/react";
import { DemoFlujoLanding } from "@/components/demo-flujo-landing";
import { Badge } from "@/components/ui/badge";
import { api } from "@/convex/_generated/api";
import { MODO_SIN_DEPLOYMENT } from "@/lib/modo";

const hasConvexDeployment = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);

const PASOS_FLUJO = [
  {
    numero: "1",
    color: "bg-teal text-ink",
    titulo: "Creas un cobro con monto fijo",
    descripcion:
      "Escribes concepto e importe desde tu panel. PAYVRO genera un link y un QR CoDi único para ese pedido.",
    detalle: "Monto exacto · Folio automático",
  },
  {
    numero: "2",
    color: "bg-magenta text-white",
    titulo: "Tu cliente escanea y PAYVRO verifica",
    descripcion:
      "Paga con CoDi desde su app bancaria. El servidor consulta api.pey.mx con tu llave y valida monto, método y cuenta.",
    detalle: "Consulta autenticada · Sin capturas",
  },
  {
    numero: "3",
    color: "bg-orange text-ink",
    titulo: "Se libera una sola vez con bitácora",
    descripcion:
      "Solo un pago exacto pasa a Liberado y queda en bitácora inmutable. Cualquier pago raro se detiene En revisión.",
    detalle: "Una sola liberación por cobro · Cuarentena automática",
  },
] as const;

const CASOS_USO = [
  {
    titulo: "Mostrador y entregas",
    descripcion:
      "Muestra el QR en caja o pantalla. Entregas en cuanto el panel marca Liberado, sin pedir foto del recibo.",
    etiqueta: "Mostrador",
    monto: "$185.00 MXN",
    estado: "Liberado",
    chipClase: "bg-petroleo text-white",
  },
  {
    titulo: "Ventas por mensaje",
    descripcion:
      "Envía el link de pago por WhatsApp o Instagram. Adiós a los comprobantes editados y a esperar confirmación manual.",
    etiqueta: "Pedido #214",
    monto: "$450.00 MXN",
    estado: "Pago verificado",
    chipClase: "bg-[#D6F2F0] text-[#04575F]",
  },
  {
    titulo: "Citas y consultorios",
    descripcion:
      "Confirma consultas o anticipos con monto fijo y folio rastreable antes de apartar horario en tu agenda.",
    etiqueta: "Consulta",
    monto: "$800.00 MXN",
    estado: "Liberado",
    chipClase: "bg-petroleo text-white",
  },
  {
    titulo: "Servicios y cotizaciones",
    descripcion:
      "Cada anticipo y liquidación tiene su propia bitácora de eventos para cerrar el día sin cuadrar hojas de cálculo.",
    etiqueta: "Anticipo 50%",
    monto: "$1,200.00 MXN",
    estado: "Bitácora lista",
    chipClase: "bg-tint text-ink",
  },
] as const;

const PILARES = [
  {
    barra: "bg-teal",
    titulo: "Directo a tu cuenta bancaria",
    descripcion:
      "Usas tu propia cuenta bancaria y tu propia llave de api.pey.mx. PAYVRO no recibe, intermedia ni custodia tus fondos.",
  },
  {
    barra: "bg-magenta",
    titulo: "Sin comprobantes de WhatsApp",
    descripcion:
      "Ni capturas ni páginas de retorno cuentan como pago. El motor valida monto exacto, método CoDi y cuenta destino en el servidor.",
  },
  {
    barra: "bg-yellow",
    titulo: "Bitácora inmutable y cuarentena",
    descripcion:
      "Cada transición se registra en historial de solo lectura. Si llega un pago fuera de regla, se aísla En revisión sin liberarse en falso.",
  },
  {
    barra: "bg-orange",
    titulo: "Código disponible y auto-hospedable",
    descripcion:
      "Distribuido bajo licencia FSL-1.1-ALv2. Una instalación por negocio: tú controlas tus credenciales y tu historial.",
  },
] as const;

export default function HomePage() {
  const instalacion = useQuery(api.publico.instalacion, hasConvexDeployment ? {} : "skip");
  const modo = instalacion?.modo ?? (hasConvexDeployment ? undefined : MODO_SIN_DEPLOYMENT);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/92 backdrop-blur-md">
        <div className="mx-auto flex min-h-[72px] w-full max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link href="/" className="inline-flex min-h-11 shrink-0 items-center rounded-md">
              <Image
                src="/brand/payvro-logo-claro.svg"
                alt="PAYVRO"
                width={144}
                height={29}
                className="h-6 w-auto sm:h-[29px]"
                priority
              />
            </Link>
            {modo === "demo" ? <Badge variant="demo">DEMO</Badge> : null}
          </div>

          <nav aria-label="Navegación principal" className="flex items-center gap-1 sm:gap-2">
            <a
              href="#como-funciona"
              className="hidden min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-ink transition-colors hover:bg-ink/5 md:inline-flex"
            >
              Cómo funciona
            </a>
            <a
              href="#para-quien"
              className="hidden min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-ink transition-colors hover:bg-ink/5 md:inline-flex"
            >
              Para tu negocio
            </a>
            <a
              href="#arquitectura"
              className="hidden min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-ink transition-colors hover:bg-ink/5 md:inline-flex"
            >
              Por qué PAYVRO OS
            </a>
            <Link
              href="/panel"
              className="payvro-btn inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-petroleo px-4 text-sm font-bold whitespace-nowrap text-white hover:bg-ink sm:px-5"
            >
              Abrir panel
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 lg:py-20">
          <div className="flex min-w-0 flex-col items-start gap-6">
            <h1 className="font-display text-4xl leading-[1.08] font-bold tracking-[-0.03em] text-balance text-ink sm:text-5xl lg:text-[3.35rem]">
              Cobra y libera, sin comprobantes.
            </h1>

            <p className="max-w-[54ch] text-lg leading-relaxed text-muted sm:text-[1.15rem]">
              PAYVRO OS genera un QR CoDi de monto fijo, verifica el pago directo en{" "}
              <span className="font-mono text-[0.95em] font-semibold text-ink">api.pey.mx</span> con tu propia llave y
              libera cada pedido una sola vez con bitácora inmutable.
            </p>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
              <Link
                href="/panel"
                className="payvro-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-petroleo px-7 py-3 text-base font-bold text-white hover:bg-ink"
              >
                Ir al panel
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="size-4 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path d="M4.5 10h11M11 5.5 15.5 10 11 14.5" />
                </svg>
              </Link>
              <a
                href="#como-funciona"
                className="payvro-btn inline-flex min-h-12 items-center justify-center rounded-full border border-ink/25 bg-transparent px-6 py-3 text-base font-bold text-ink hover:border-ink hover:bg-ink/5"
              >
                Cómo funciona
              </a>
            </div>

            <ul className="flex flex-wrap gap-x-6 gap-y-2.5 pt-2 text-sm font-semibold text-ink">
              <li className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-teal" />
                Tu propia llave api.pey.mx
              </li>
              <li className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-yellow" />
                Directo a tu cuenta bancaria
              </li>
              <li className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-orange" />
                Código disponible (FSL-1.1-ALv2)
              </li>
            </ul>
          </div>

          <div className="min-w-0">
            <DemoFlujoLanding />
          </div>
        </section>

        <section id="demo-video" aria-labelledby="video-titulo" className="border-t border-line bg-tint/55 py-14 sm:py-20">
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 sm:px-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <h2
                id="video-titulo"
                className="font-display text-3xl leading-tight font-bold tracking-[-0.02em] text-balance text-ink sm:text-4xl"
              >
                Míralo en 15 segundos.
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-muted sm:text-right">
                De la intención de cobro al QR CoDi verificado en api.pey.mx y liberado en bitácora.
              </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-ink/15 bg-ink p-2 shadow-[0_24px_56px_-28px_rgba(20,43,59,0.5)] sm:p-3">
              <div className="flex items-center justify-between px-2 pb-2.5 pt-1 text-xs text-paper/75">
                <span className="inline-flex items-center gap-1.5" aria-hidden="true">
                  <span className="size-2 rounded-[2px] bg-teal" />
                  <span className="size-2 rounded-[2px] bg-magenta" />
                  <span className="size-2 rounded-[2px] bg-yellow" />
                  <span className="size-2 rounded-[2px] bg-orange" />
                </span>
                <span className="font-mono text-[11px] tracking-wide text-paper/70">payvro-os · 0:15</span>
              </div>
              <video
                controls
                playsInline
                preload="metadata"
                poster="/media/payvro-os-poster.png"
                src="/media/payvro-os-intro.mp4"
                aria-label="Recorrido de 15 segundos de PAYVRO OS"
                className="aspect-video w-full rounded-xl bg-ink object-cover"
              />
            </div>
          </div>
        </section>

        <section id="como-funciona" className="border-y border-line bg-white py-16 sm:py-24">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
            <div className="mb-10 max-w-2xl">
              <h2 className="font-display text-3xl leading-tight font-bold tracking-[-0.02em] text-balance text-ink sm:text-4xl">
                Cómo funciona en 3 pasos.
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-muted">
                Un flujo pensado para que cobrar con CoDi sea tan claro como recibir efectivo, pero verificado en el
                servidor.
              </p>
            </div>

            <ol className="grid gap-5 md:grid-cols-3">
              {PASOS_FLUJO.map((paso) => (
                <li
                  key={paso.numero}
                  className="flex flex-col gap-4 rounded-2xl border border-line bg-paper/55 p-6"
                >
                  <span
                    aria-hidden="true"
                    className={`inline-flex size-11 items-center justify-center rounded-xl font-display text-xl font-bold ${paso.color}`}
                  >
                    {paso.numero}
                  </span>
                  <h3 className="font-display text-xl font-bold tracking-tight text-ink">{paso.titulo}</h3>
                  <p className="text-base leading-relaxed text-muted">{paso.descripcion}</p>
                  <p className="mt-auto border-t border-line/80 pt-3 font-mono text-xs font-semibold text-petroleo">
                    {paso.detalle}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="para-quien" className="bg-paper py-16 sm:py-24">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
            <div className="mb-10 max-w-2xl">
              <h2 className="font-display text-3xl leading-tight font-bold tracking-[-0.02em] text-balance text-ink sm:text-4xl">
                Hecho para cobrar todos los días en México.
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-muted">
                De mostradores a ventas por mensaje: menos fricción al cobrar y confirmación verificada antes de
                entregar.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {CASOS_USO.map((caso) => (
                <article
                  key={caso.titulo}
                  className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper/70 px-4 py-3">
                    <div className="min-w-0">
                      <span className="block text-xs font-semibold text-muted">{caso.etiqueta}</span>
                      <span className="font-display text-lg font-bold text-ink tabular-nums">{caso.monto}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${caso.chipClase}`}
                    >
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                      {caso.estado}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold tracking-tight text-ink">{caso.titulo}</h3>
                  <p className="text-base leading-relaxed text-muted">{caso.descripcion}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="arquitectura" className="border-y border-line bg-white py-16 sm:py-24">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
            <div className="mb-10 max-w-2xl">
              <h2 className="font-display text-3xl leading-tight font-bold tracking-[-0.02em] text-balance text-ink sm:text-4xl">
                Por qué PAYVRO OS.
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-muted">
                Las reglas viven en el motor del servidor, no en la buena fe de una captura de pantalla.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {PILARES.map((pilar) => (
                <article key={pilar.titulo} className="flex flex-col gap-3 border-t border-line pt-5">
                  <span aria-hidden="true" className={`h-2 w-7 rounded-sm ${pilar.barra}`} />
                  <h3 className="font-display text-lg font-bold tracking-tight text-ink">{pilar.titulo}</h3>
                  <p className="text-sm leading-relaxed text-muted">{pilar.descripcion}</p>
                </article>
              ))}
            </div>

            <div className="mt-10 max-w-3xl rounded-2xl bg-tint px-6 py-5">
              <p className="text-sm leading-relaxed text-ink">
                El modo de práctica y el modo LIVE comparten el mismo motor de estados, verificación y bitácora. Puedes
                recorrer todo el flujo de prueba sin mover dinero real antes de conectar tu llave de{" "}
                <span className="font-mono font-semibold">api.pey.mx</span> en tu propia instalación.
              </p>
            </div>
          </div>
        </section>

        <section className="border-b border-line bg-tint py-16 sm:py-20">
          <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-5 text-center sm:px-8">
            <h2 className="font-display text-3xl leading-tight font-bold tracking-[-0.02em] text-balance text-ink sm:text-4xl">
              Crea un cobro y míralo pasar a Liberado.
            </h2>
            <p className="max-w-xl text-base leading-relaxed text-ink/80 sm:text-lg">
              Abre el panel, genera tu primer cobro CoDi y comprueba cómo se registra cada paso en la bitácora.
            </p>
            <div className="mt-1 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
              <Link
                href="/panel"
                className="payvro-btn inline-flex min-h-12 items-center justify-center rounded-full bg-petroleo px-7 py-3 text-base font-bold text-white hover:bg-ink"
              >
                Probar en el panel
              </Link>
              <a
                href="https://github.com/GNOSIXSI/payvro-os"
                target="_blank"
                rel="noreferrer"
                className="payvro-btn inline-flex min-h-12 items-center justify-center rounded-full border border-ink/25 bg-white px-6 py-3 text-base font-bold text-ink hover:border-ink"
              >
                Ver código en GitHub
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-paper py-12 text-center">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 px-5 sm:px-8">
          <Image
            src="/brand/payvro-logo-claro.svg"
            alt=""
            aria-hidden="true"
            width={132}
            height={27}
            className="h-[27px] w-auto"
          />
          <p className="font-display text-lg font-bold text-ink">De la intención a la venta verificada.</p>
          <p className="text-sm text-muted">
            PAYVRO OS · Código disponible bajo licencia FSL-1.1-ALv2 · Hecho en México.
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm font-semibold text-petroleo">
            <Link href="/panel" className="inline-flex min-h-11 items-center hover:underline">
              Panel de cobros
            </Link>
            <a
              href="https://github.com/GNOSIXSI/payvro-os"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center hover:underline"
            >
              GitHub
            </a>
          </div>
          <p className="mt-3 max-w-2xl border-t border-line pt-5 text-xs leading-relaxed text-muted">
            PAYVRO OS es un proyecto de software independiente. No está afiliado, respaldado ni patrocinado por Pey® ni
            CoDi®. El dinero fluye directo entre cuentas bancarias; PAYVRO no recibe, intermedia ni custodia fondos.
          </p>
        </div>
      </footer>
    </div>
  );
}
