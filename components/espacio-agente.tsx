"use client";

import Image from "next/image";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CargaSeccion } from "@/components/carga-payvro";
import { ConfiguraConvex } from "@/components/configura-convex";
import { MensajeOperacion } from "@/components/mensaje-operacion";
import { TarjetaDatosAgente, type DatosAgente } from "@/components/tarjetas-agente";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { HAY_CONVEX } from "@/lib/hay-convex";
import { mensajeDeError } from "@/lib/mensaje-error";
import { PROMPT_AGENTE_MAX, filtrarTextoEntrada, sanitizarTexto } from "@/lib/sanitizar";
import { formatoFechaHora } from "@/lib/tiempo";
import { cn } from "@/lib/utils";

const CHIPS_INICIO = [
  "Resumen de hoy",
  "Cobros pendientes",
  "Pagos en revisión",
  "Prepara cobro de $450 por Consulta",
] as const;

const ESPERA_TEXTO_MS = 320;

type PistaAnimacion = {
  clave: string;
  lista: boolean;
  vistos: string[];
  animandoId: string | null;
};

type MensajeAgente = {
  mensajeId: string;
  rol: "dueno" | "agente";
  texto: string;
  datos?: unknown;
};

export function EspacioAgente({ consultaInicial = "" }: { consultaInicial?: string }) {
  const sesiones = useQuery(api.agente.listarSesiones, HAY_CONVEX ? {} : "skip");
  const crearSesion = useMutation(api.agente.crearSesion);
  const eliminarSesion = useMutation(api.agente.eliminarSesion);
  const enviarMensaje = useMutation(api.agente.enviarMensaje);

  const [sesionSeleccionada, setSesionSeleccionada] = useState<Id<"sesionesAgente"> | null>(null);
  const [entrada, setEntrada] = useState(() => filtrarTextoEntrada(consultaInicial, PROMPT_AGENTE_MAX));
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [confirmarId, setConfirmarId] = useState<Id<"sesionesAgente"> | null>(null);
  const finMensajesRef = useRef<HTMLDivElement | null>(null);
  const [pista, setPista] = useState<PistaAnimacion>({ clave: "", lista: false, vistos: [], animandoId: null });

  const sesionActivaId: Id<"sesionesAgente"> | null =
    sesionSeleccionada && sesiones?.some((s) => s.sesionId === sesionSeleccionada)
      ? sesionSeleccionada
      : (sesiones?.[0]?.sesionId ?? null);

  const mensajes = useQuery(
    api.agente.listarMensajes,
    HAY_CONVEX && sesionActivaId ? { sesionId: sesionActivaId } : "skip",
  );

  const sesionClave = sesionActivaId ?? "";
  let animacion = pista;
  if (animacion.clave !== sesionClave) {
    animacion = { clave: sesionClave, lista: false, vistos: [], animandoId: null };
  }
  if (mensajes && !animacion.lista) {
    animacion = {
      clave: sesionClave,
      lista: true,
      vistos: mensajes.map((mensaje) => mensaje.mensajeId),
      animandoId: null,
    };
  } else if (mensajes && animacion.lista) {
    const nuevos = mensajes.filter(
      (mensaje) => mensaje.rol === "agente" && !animacion.vistos.includes(mensaje.mensajeId),
    );
    if (nuevos.length > 0) {
      const ultimo = nuevos[nuevos.length - 1];
      if (ultimo && animacion.animandoId !== ultimo.mensajeId) {
        animacion = {
          ...animacion,
          vistos: [...animacion.vistos, ...nuevos.map((mensaje) => mensaje.mensajeId)],
          animandoId: ultimo.mensajeId,
        };
      }
    }
  }
  if (animacion !== pista) {
    setPista(animacion);
  }
  const animandoId = animacion.animandoId;

  const listaMensajes = mensajes ?? [];

  useEffect(() => {
    finMensajesRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [mensajes?.length, animandoId]);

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
      setDrawer(false);
      setConfirmarId(null);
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
      if (sesionSeleccionada === sesionId) setSesionSeleccionada(null);
      setConfirmarId(null);
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    }
  }

  async function enviarTexto(textoBruto: string) {
    const limpio = sanitizarTexto(textoBruto, PROMPT_AGENTE_MAX);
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

  const vacio = listaMensajes.length === 0;
  const compositor = (
    <form onSubmit={manejarSubmit} className="w-full">
      <label htmlFor="consulta-agente" className="sr-only">
        Escribe tu consulta al Agente
      </label>
      <div className="flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 shadow-sm">
        <input
          id="consulta-agente"
          name="consulta"
          maxLength={PROMPT_AGENTE_MAX}
          disabled={enviando}
          value={entrada}
          onChange={(evento) => setEntrada(filtrarTextoEntrada(evento.target.value, PROMPT_AGENTE_MAX))}
          placeholder="Pregunta por tus cobros…"
          className="min-h-11 w-full flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
        />
        <span className="shrink-0 text-xs tabular-nums text-muted">{entrada.length}/280</span>
        <Button type="submit" disabled={enviando || entrada.trim().length === 0} className="h-10 min-h-10 shrink-0 rounded-full px-4">
          {enviando ? "Enviando…" : "Enviar"}
        </Button>
      </div>
    </form>
  );

  return (
    <div className="relative mx-auto flex min-h-[calc(100dvh-8rem)] w-full max-w-2xl flex-col">
      <header className="flex items-center justify-between gap-3 py-1">
        <h1 className="font-display text-lg font-semibold tracking-tight text-ink">Agente</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-expanded={drawer}
            onClick={() => setDrawer(true)}
            className="payvro-btn inline-flex min-h-10 cursor-pointer items-center rounded-full px-3 text-sm font-medium text-muted hover:bg-paper hover:text-ink"
          >
            Sesiones ({sesiones.length})
          </button>
          <button
            type="button"
            disabled={enviando}
            onClick={() => void manejarNuevaSesion()}
            className="payvro-btn inline-flex min-h-10 cursor-pointer items-center rounded-full border border-line bg-white px-3 text-sm font-semibold text-ink hover:border-petroleo"
          >
            + Nueva
          </button>
        </div>
      </header>

      {vacio ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 py-10 text-center">
          <Image src="/brand/payvro-isotipo-color.svg" alt="" aria-hidden="true" width={48} height={48} className="size-12" />
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">¿En qué te ayudo con tus cobros hoy?</h2>
          <div className="w-full">{compositor}</div>
          <div className="flex max-w-xl flex-wrap justify-center gap-2">
            {CHIPS_INICIO.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={enviando}
                onClick={() => void enviarTexto(chip)}
                className="payvro-btn inline-flex min-h-10 cursor-pointer items-center rounded-full border border-line bg-white px-4 text-xs font-semibold text-ink hover:border-petroleo disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>
          <p className="max-w-md text-xs leading-relaxed text-muted">
            Solo consulta los datos de tu negocio y prepara borradores. Tú confirmas antes de emitir un cobro.
          </p>
          {enviando ? <Pildora texto="Consultando cobros en Convex…" /> : null}
        </div>
      ) : (
        <>
          <div className="flex flex-1 flex-col gap-4 py-6">
            {listaMensajes.map((mensaje) =>
              mensaje.rol === "dueno" ? (
                <div key={mensaje.mensajeId} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl bg-ink px-4 py-2.5 text-sm leading-relaxed text-white">
                    {mensaje.texto}
                  </div>
                </div>
              ) : (
                <RespuestaAgente
                  key={mensaje.mensajeId}
                  mensaje={mensaje}
                  animar={mensaje.mensajeId === animandoId}
                  onSugerencia={(consulta) => void enviarTexto(consulta)}
                />
              ),
            )}
            {enviando && animandoId === null ? <Pildora texto="Consultando cobros en Convex…" /> : null}
            <div ref={finMensajesRef} />
          </div>
          <div className="sticky bottom-0 bg-paper/95 py-3 backdrop-blur-sm">
            {error ? (
              <div className="mb-3">
                <MensajeOperacion texto={error} />
              </div>
            ) : null}
            {compositor}
          </div>
        </>
      )}

      {vacio && error ? <MensajeOperacion texto={error} /> : null}

      {drawer ? (
        <div className="fixed inset-0 z-40 bg-ink/30" onClick={() => setDrawer(false)}>
          <aside
            aria-label="Sesiones del Agente"
            className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col border-l border-line bg-white p-4 shadow-xl"
            onClick={(evento) => evento.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-ink">Sesiones</h2>
              <button
                type="button"
                onClick={() => setDrawer(false)}
                className="payvro-btn inline-flex min-h-10 cursor-pointer items-center px-2 text-sm font-medium text-muted"
              >
                Cerrar
              </button>
            </div>
            {sesiones.length === 0 ? (
              <p className="text-sm text-muted">Aún no hay sesiones guardadas.</p>
            ) : (
              <ul className="flex flex-col gap-2 overflow-y-auto">
                {sesiones.map((sesion) => {
                  const activa = sesion.sesionId === sesionActivaId;
                  const confirmar = confirmarId === sesion.sesionId;
                  return (
                    <li key={sesion.sesionId} className="rounded-xl border border-line p-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSesionSeleccionada(sesion.sesionId);
                            setDrawer(false);
                          }}
                          aria-current={activa ? "true" : undefined}
                          className={cn(
                            "payvro-btn flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col items-start rounded-lg px-2 text-left",
                            activa ? "bg-paper" : "hover:bg-paper/70",
                          )}
                        >
                          <span className="w-full truncate text-sm font-semibold text-ink">{sesion.titulo}</span>
                          <span className="text-[11px] tabular-nums text-muted">{formatoFechaHora(sesion.actualizadaEn)}</span>
                        </button>
                        {confirmar ? null : (
                          <button
                            type="button"
                            aria-label={`Eliminar sesión ${sesion.titulo}`}
                            onClick={() => setConfirmarId(sesion.sesionId)}
                            className="payvro-btn inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-paper hover:text-ink"
                          >
                            <IconoBasura />
                          </button>
                        )}
                      </div>
                      {confirmar ? (
                        <ConfirmacionBorradoSesion
                          onCancelar={() => setConfirmarId(null)}
                          onEliminar={() => void manejarEliminar(sesion.sesionId)}
                        />
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        </div>
      ) : null}
    </div>
  );
}

export function ConfirmacionBorradoSesion({
  onCancelar,
  onEliminar,
}: {
  onCancelar: () => void;
  onEliminar: () => void;
}) {
  return (
    <div role="group" aria-label="Confirmar eliminación" className="mt-2 rounded-xl bg-[#FDECEC] px-3 py-3">
      <p className="text-sm text-[#7F1D1D]">¿Seguro que quieres eliminarla? No podrás consultarla otra vez.</p>
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="payvro-btn inline-flex min-h-10 cursor-pointer items-center rounded-lg px-3 text-sm font-semibold text-ink"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onEliminar}
          className="payvro-btn inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-[#B42318] px-3 text-sm font-semibold text-white"
        >
          Eliminar
        </button>
      </div>
    </div>
  );
}

function RespuestaAgente({
  mensaje,
  animar,
  onSugerencia,
}: {
  mensaje: MensajeAgente;
  animar: boolean;
  onSugerencia: (consulta: string) => void;
}) {
  const [paso, setPaso] = useState<"listo" | "texto">(animar ? "listo" : "texto");

  useEffect(() => {
    if (!animar) return;
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const espera = reducido ? 0 : ESPERA_TEXTO_MS;
    const aTexto = window.setTimeout(() => setPaso("texto"), espera);
    return () => window.clearTimeout(aTexto);
  }, [animar]);

  return (
    <div className="flex items-start gap-2.5">
      <Image src="/brand/payvro-isotipo-color.svg" alt="" aria-hidden="true" width={28} height={28} className="mt-0.5 size-7 shrink-0" />
      <div className="min-w-0 flex-1">
        {animar && paso !== "texto" ? <Pildora texto={paso === "listo" ? "Listo" : "Consultando cobros en Convex…"} /> : null}
        {paso === "texto" ? (
          <div className="rounded-2xl border border-line bg-white p-4">
            <p className="text-sm leading-relaxed text-ink">
              <TextoRevelado texto={mensaje.texto} animar={animar} />
            </p>
            {mensaje.datos ? (
              <TarjetaDatosAgente datos={mensaje.datos as DatosAgente} onSugerencia={onSugerencia} />
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function TextoRevelado({ texto, animar }: { texto: string; animar: boolean }) {
  const [corte, setCorte] = useState(animar ? 0 : texto.length);

  useEffect(() => {
    if (!animar) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const inmediato = window.setTimeout(() => setCorte(texto.length), 0);
      return () => window.clearTimeout(inmediato);
    }
    const inicio = performance.now();
    let marco = 0;
    const tick = (ahora: number) => {
      const avance = Math.min(1, (ahora - inicio) / 1200);
      setCorte(Math.max(1, Math.ceil(texto.length * avance)));
      if (avance < 1) marco = requestAnimationFrame(tick);
    };
    marco = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(marco);
  }, [animar, texto]);

  return <>{texto.slice(0, corte)}</>;
}

function Pildora({ texto }: { texto: string }) {
  return (
    <p role="status" className="inline-flex min-h-8 items-center rounded-full border border-line bg-white px-3 text-xs font-medium text-muted">
      {texto}
    </p>
  );
}

function IconoBasura() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
    </svg>
  );
}


