"use client";

import Image from "next/image";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CargaSeccion } from "@/components/carga-payvro";
import { ConfiguraConvex } from "@/components/configura-convex";
import { MensajeOperacion } from "@/components/mensaje-operacion";
import { TarjetaDatosAgente, type DatosAgente } from "@/components/tarjetas-agente";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { HAY_CONVEX } from "@/lib/hay-convex";
import { mensajeDeError } from "@/lib/mensaje-error";
import { formatoFechaHora } from "@/lib/tiempo";
import { cn } from "@/lib/utils";

const CHIPS_INICIO = [
  "Resumen de hoy",
  "¿Hay pagos en revisión?",
  "Estado del sistema y cuenta pey",
  "Prepara cobro de $450 por Consulta",
] as const;

export function EspacioAgente({ consultaInicial = "" }: { consultaInicial?: string }) {
  const sesiones = useQuery(api.agente.listarSesiones, HAY_CONVEX ? {} : "skip");
  const crearSesion = useMutation(api.agente.crearSesion);
  const eliminarSesion = useMutation(api.agente.eliminarSesion);
  const enviarMensaje = useMutation(api.agente.enviarMensaje);

  const [sesionSeleccionada, setSesionSeleccionada] = useState<Id<"sesionesAgente"> | null>(null);
  const [entrada, setEntrada] = useState(consultaInicial);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mostrarSesionesMovil, setMostrarSesionesMovil] = useState(false);
  const finMensajesRef = useRef<HTMLDivElement | null>(null);

  const sesionActivaId: Id<"sesionesAgente"> | null =
    sesionSeleccionada && sesiones?.some((s) => s.sesionId === sesionSeleccionada)
      ? sesionSeleccionada
      : (sesiones?.[0]?.sesionId ?? null);

  const sesionActiva = sesiones?.find((s) => s.sesionId === sesionActivaId) ?? null;

  const mensajes = useQuery(
    api.agente.listarMensajes,
    HAY_CONVEX && sesionActivaId ? { sesionId: sesionActivaId } : "skip",
  );

  useEffect(() => {
    finMensajesRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [mensajes?.length]);

  if (!HAY_CONVEX) {
    return <ConfiguraConvex />;
  }

  if (sesiones === undefined) {
    return <CargaSeccion mensaje="Cargando sesiones del Agente…" />;
  }

  async function manejarNuevaSesion() {
    setError(null);
    setEnviando(true);
    try {
      const { sesionId } = await crearSesion({});
      setSesionSeleccionada(sesionId);
      setMostrarSesionesMovil(false);
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setEnviando(false);
    }
  }

  async function manejarEliminar(sesionId: Id<"sesionesAgente">) {
    setError(null);
    try {
      await eliminarSesion({ sesionId });
      if (sesionSeleccionada === sesionId) {
        setSesionSeleccionada(null);
      }
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    }
  }

  async function enviarTexto(textoBruto: string) {
    const limpio = textoBruto.trim();
    if (!limpio || enviando) return;
    setError(null);
    setEnviando(true);
    try {
      let destino = sesionActivaId;
      if (!destino) {
        const creada = await crearSesion({});
        destino = creada.sesionId;
        setSesionSeleccionada(destino);
      }
      setEntrada("");
      await enviarMensaje({ sesionId: destino, texto: limpio });
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setEnviando(false);
    }
  }

  function manejarSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    void enviarTexto(entrada);
  }

  const listaMensajes = mensajes ?? [];

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Agente</h1>
          <p className="mt-1 text-sm text-muted">
            Consultas verificadas sobre tus cobros reales y borradores con confirmación manual.
          </p>
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <Button
            type="button"
            variant="outline"
            onClick={() => setMostrarSesionesMovil((v) => !v)}
            aria-expanded={mostrarSesionesMovil}
          >
            Sesiones ({sesiones.length})
          </Button>
          <Button type="button" disabled={enviando} onClick={() => void manejarNuevaSesion()}>
            Nueva sesión
          </Button>
        </div>
      </header>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[272px_minmax(0,1fr)]">
        <aside
          aria-label="Sesiones del Agente"
          className={cn(
            "flex-col gap-3 rounded-2xl border border-line bg-white p-4",
            mostrarSesionesMovil ? "flex" : "hidden lg:flex",
          )}
        >
          <Button
            type="button"
            disabled={enviando}
            onClick={() => void manejarNuevaSesion()}
            className="w-full gap-2"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Nueva sesión
          </Button>

          {sesiones.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line bg-paper/50 p-3.5 text-xs leading-relaxed text-muted">
              Aún no hay sesiones guardadas. Crea una nueva o elige una consulta sugerida.
            </p>
          ) : (
            <ul className="flex max-h-[520px] flex-col gap-1.5 overflow-y-auto pr-0.5">
              {sesiones.map((sesion) => {
                const activa = sesion.sesionId === sesionActivaId;
                return (
                  <li key={sesion.sesionId} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSesionSeleccionada(sesion.sesionId);
                        setMostrarSesionesMovil(false);
                      }}
                      aria-current={activa ? "true" : undefined}
                      className={cn(
                        "payvro-btn flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col items-start rounded-xl border px-3 py-2 text-left",
                        activa
                          ? "border-petroleo/40 bg-paper text-ink"
                          : "border-transparent bg-transparent text-ink hover:bg-paper/65",
                      )}
                    >
                      <span className="w-full truncate text-sm font-semibold">{sesion.titulo}</span>
                      <span className="text-[11px] text-muted tabular-nums">
                        {formatoFechaHora(sesion.actualizadaEn)}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Eliminar sesión ${sesion.titulo}`}
                      onClick={() => void manejarEliminar(sesion.sesionId)}
                      className="payvro-btn inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-paper hover:text-ink"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                      </svg>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <section
          aria-label="Conversación con el Agente"
          className="flex min-h-[540px] min-w-0 flex-col rounded-2xl border border-line bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <Image
                src="/brand/payvro-isotipo-color.svg"
                alt=""
                aria-hidden="true"
                width={24}
                height={24}
                className="size-6 shrink-0"
              />
              <h2 className="truncate font-display text-base font-semibold text-ink">
                {sesionActiva ? sesionActiva.titulo : "Agente PAYVRO"}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-muted">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-petroleo" />
              Datos reales de Convex
            </span>
          </div>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
            {listaMensajes.length === 0 ? (
              <div className="my-auto flex flex-col items-center gap-5 py-8 text-center">
                <Image
                  src="/brand/payvro-isotipo-color.svg"
                  alt=""
                  aria-hidden="true"
                  width={48}
                  height={48}
                  className="size-12"
                />
                <div className="max-w-md space-y-1.5">
                  <h3 className="font-display text-xl font-bold text-ink">Agente operativo PAYVRO</h3>
                  <p className="text-sm leading-relaxed text-muted">
                    Consulta el resumen del día, revisa pagos en cuarentena, verifica tu cuenta en pey o prepara un
                    borrador de cobro sin ejecutar cargos automáticos.
                  </p>
                </div>
                <div className="flex max-w-xl flex-wrap justify-center gap-2">
                  {CHIPS_INICIO.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={enviando}
                      onClick={() => void enviarTexto(chip)}
                      className="payvro-btn inline-flex min-h-10 cursor-pointer items-center rounded-full border border-line bg-paper px-4 text-xs font-semibold text-ink hover:border-petroleo hover:text-petroleo disabled:opacity-50"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {listaMensajes.map((mensaje) =>
                  mensaje.rol === "dueno" ? (
                    <div key={mensaje.mensajeId} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-ink px-4 py-2.5 text-sm leading-relaxed text-white sm:max-w-[75%]">
                        {mensaje.texto}
                      </div>
                    </div>
                  ) : (
                    <div key={mensaje.mensajeId} className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-paper">
                        <Image
                          src="/brand/payvro-isotipo-color.svg"
                          alt=""
                          aria-hidden="true"
                          width={18}
                          height={18}
                          className="size-[18px]"
                        />
                      </div>
                      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-line bg-white p-4 shadow-2xs">
                        <p className="text-sm leading-relaxed text-ink">{mensaje.texto}</p>
                        {mensaje.datos ? (
                          <TarjetaDatosAgente
                            datos={mensaje.datos as DatosAgente}
                            onSugerencia={(consulta) => void enviarTexto(consulta)}
                          />
                        ) : null}
                      </div>
                    </div>
                  ),
                )}
                <div ref={finMensajesRef} />
              </div>
            )}
          </div>

          <div className="border-t border-line bg-paper/45 p-4">
            {error ? (
              <div className="mb-3">
                <MensajeOperacion texto={error} />
              </div>
            ) : null}
            <form onSubmit={manejarSubmit} className="flex items-center gap-2">
              <label htmlFor="consulta-agente" className="sr-only">
                Escribe tu consulta al Agente
              </label>
              <Input
                id="consulta-agente"
                name="consulta"
                maxLength={500}
                disabled={enviando}
                value={entrada}
                onChange={(e) => setEntrada(e.target.value)}
                placeholder="Pregunta por tus cobros o escribe «Prepara cobro de $450 por Consulta»…"
                className="flex-1 bg-white text-sm"
              />
              <Button type="submit" disabled={enviando || entrada.trim().length === 0} className="shrink-0 px-5">
                {enviando ? "Enviando…" : "Enviar"}
              </Button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
