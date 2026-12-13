"use client";

import Link from "next/link";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { ChipEstado } from "@/components/chip-estado";
import { MensajeOperacion } from "@/components/mensaje-operacion";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { aplicarTema, useTema } from "@/components/tema-payvro";
import { api } from "@/convex/_generated/api";
import { colorTextoMarca } from "@/lib/contraste";
import { estadoParaDueno } from "@/lib/estados";
import { mensajeDeError } from "@/lib/mensaje-error";
import {
  COLORES_MARCA,
  GIROS,
  cuentaListaVigente,
  esColorMarca,
  esGiro,
  esperaExpiracionCuentaMs,
  type ColorMarca,
  type Giro,
} from "@/lib/negocio-opciones";
import { NOMBRE_NEGOCIO_MAX, filtrarTextoEntrada, sanitizarTexto } from "@/lib/sanitizar";
import { formatoFechaHora } from "@/lib/tiempo";
import { cn } from "@/lib/utils";

export type NegocioAjustes = {
  nombre: string;
  giro: string;
  colorMarca: string;
  modo: "demo" | "live";
  cuentaLista: boolean;
  cuentaVigenciaHasta?: number;
  cobrosPausados: boolean;
};

export function FormaAjustes({ negocio }: { negocio: NegocioAjustes }) {
  const actualizar = useMutation(api.negocio.actualizarPerfil);
  const [nombre, setNombre] = useState(() => filtrarTextoEntrada(negocio.nombre, NOMBRE_NEGOCIO_MAX));
  const [giro, setGiro] = useState<Giro>(esGiro(negocio.giro) ? negocio.giro : "tienda");
  const [color, setColor] = useState<ColorMarca>(
    esColorMarca(negocio.colorMarca) ? negocio.colorMarca : "#076B76",
  );
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [pendiente, setPendiente] = useState(false);
  const tema = useTema();

  const textoPreview = colorTextoMarca(color);
  const etiquetaGiro = GIROS.find((g) => g.valor === giro)?.etiqueta ?? "Negocio";
  const nombreVisible = nombre.trim() || "Mi negocio";

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-2xl flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Ajustes</h1>
        <p className="mt-1 text-sm text-muted">Cómo te ven tus clientes y cómo está tu cuenta para cobrar.</p>
      </header>

      <section aria-labelledby="identidad-titulo" className="flex min-w-0 flex-col gap-6 rounded-2xl border border-line bg-white p-4 sm:p-6">
        <div>
          <h2 id="identidad-titulo" className="font-display text-lg font-semibold text-ink">
            Identidad del negocio
          </h2>
          <p className="mt-0.5 text-sm text-muted">Nombre, giro y color que aparecen en el cobro.</p>
        </div>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <Label htmlFor="nombre">Nombre</Label>
              <span className="text-xs tabular-nums text-muted">{nombre.length}/40</span>
            </div>
            <input
              id="nombre"
              name="nombre"
              maxLength={NOMBRE_NEGOCIO_MAX}
              value={nombre}
              onChange={(evento) => {
                setGuardado(false);
                setNombre(filtrarTextoEntrada(evento.target.value, NOMBRE_NEGOCIO_MAX));
              }}
              className="flex min-h-11 w-full min-w-0 rounded-md border border-line bg-white px-3 py-2 text-base text-ink shadow-sm outline-none transition-colors focus:border-ink/45"
            />
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-ink">Giro</legend>
            <select
              id="giro"
              aria-label="Giro"
              className="min-h-11 w-full min-w-0 rounded-md border border-line bg-white px-3 text-base text-ink"
              value={giro}
              onChange={(evento) => {
                if (esGiro(evento.target.value)) {
                  setGuardado(false);
                  setGiro(evento.target.value);
                }
              }}
            >
              {GIROS.map((opcion) => (
                <option key={opcion.valor} value={opcion.valor}>
                  {opcion.etiqueta}
                </option>
              ))}
            </select>
          </fieldset>
        </div>

        <MuestrasColor
          color={color}
          onColor={(valor) => {
            setGuardado(false);
            setColor(valor);
          }}
        />

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-ink">Tema</p>
          <div role="group" aria-label="Tema Claro / Oscuro" className="inline-flex w-fit rounded-full border border-line p-1">
            <button
              type="button"
              aria-pressed={tema === "claro"}
              onClick={() => aplicarTema("claro")}
              className={cn(
                "payvro-btn min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold",
                tema === "claro" ? "bg-ink text-white" : "text-muted",
              )}
            >
              Claro
            </button>
            <button
              type="button"
              aria-pressed={tema === "oscuro"}
              onClick={() => aplicarTema("oscuro")}
              className={cn(
                "payvro-btn min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold",
                tema === "oscuro" ? "bg-ink text-white" : "text-muted",
              )}
            >
              Oscuro
            </button>
          </div>
        </div>

        <div aria-label="Vista previa de cómo ve el cliente su cobro" className="overflow-hidden rounded-2xl border border-line">
          <div className="px-4 py-3" style={{ backgroundColor: color, color: textoPreview }}>
            <p className="truncate text-sm font-semibold">{nombreVisible}</p>
            <p className="text-xs opacity-80">{etiquetaGiro}</p>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3 bg-paper px-4 py-4">
            <div>
              <p className="text-sm text-muted">Consulta</p>
              <p className="font-display text-2xl font-bold tabular-nums text-ink">$450.00</p>
            </div>
            <ChipEstado {...estadoParaDueno("esperando_pago")} />
          </div>
        </div>

        {error ? <MensajeOperacion texto={error} /> : null}
        {guardado ? (
          <p className="text-sm font-medium text-petroleo" role="status">
            Cambios guardados.
          </p>
        ) : null}

        <div className="flex flex-col justify-end sm:flex-row">
          <Button
            type="button"
            className="min-h-11 w-full sm:w-auto"
            disabled={pendiente}
            onClick={() =>
              void guardarPerfil({ nombre, giro, color, actualizar, setError, setGuardado, setPendiente })
            }
          >
            {pendiente ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      </section>

      <EstadoCuentaYPausa negocio={negocio} />
    </div>
  );
}

function MuestrasColor({ color, onColor }: { color: ColorMarca; onColor: (valor: ColorMarca) => void }) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="text-sm font-medium text-ink">Color de marca</legend>
      <div className="flex flex-wrap gap-3">
        {COLORES_MARCA.map((muestra) => (
          <button
            key={muestra}
            type="button"
            aria-label={`Color ${muestra}`}
            aria-pressed={color === muestra}
            onClick={() => onColor(muestra)}
            className="payvro-btn size-11 cursor-pointer rounded-full border-2 border-white shadow-[0_0_0_1px_#d9d5c8]"
            style={{
              backgroundColor: muestra,
              outline: color === muestra ? "3px solid #076B76" : undefined,
              outlineOffset: color === muestra ? "2px" : undefined,
            }}
          />
        ))}
      </div>
    </fieldset>
  );
}

function EstadoCuentaYPausa({ negocio }: { negocio: NegocioAjustes }) {
  return (
    <section aria-labelledby="cuenta-pey-titulo" className="flex min-w-0 flex-col gap-5 rounded-2xl border border-line bg-white p-4 sm:p-6">
      <div>
        <h2 id="cuenta-pey-titulo" className="font-display text-lg font-semibold text-ink">
          Estado de cuenta Pey
        </h2>
        <p className="mt-0.5 text-sm text-muted">La cuenta con la que se verifican los cobros y la pausa operativa.</p>
      </div>
      <CuentaPey
        modo={negocio.modo}
        cuentaLista={negocio.cuentaLista}
        cuentaVigenciaHasta={negocio.cuentaVigenciaHasta}
      />
      <PausaOperativa pausados={negocio.cobrosPausados} />
    </section>
  );
}

function CuentaPey({
  modo,
  cuentaLista,
  cuentaVigenciaHasta,
}: {
  modo: "demo" | "live";
  cuentaLista: boolean;
  cuentaVigenciaHasta?: number;
}) {
  const [expiradaHasta, setExpiradaHasta] = useState<number | null>(null);

  useEffect(() => {
    const armar = (): number | undefined => {
      const espera = esperaExpiracionCuentaMs(cuentaLista, cuentaVigenciaHasta, Date.now());
      if (espera === null) return undefined;
      return window.setTimeout(() => {
        if (!cuentaListaVigente(cuentaLista, cuentaVigenciaHasta, Date.now())) {
          setExpiradaHasta(cuentaVigenciaHasta ?? null);
        } else {
          timerId = armar();
        }
      }, espera);
    };
    let timerId = armar();
    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [cuentaLista, cuentaVigenciaHasta]);

  const vigente = cuentaLista && (cuentaVigenciaHasta === undefined || expiradaHasta !== cuentaVigenciaHasta);

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-paper/60 px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-medium text-ink">
          <span aria-hidden="true" className={vigente ? "size-2 rounded-full bg-[#16A34A]" : "size-2 rounded-full bg-orange"} />
          Cuenta Pey: {vigente ? "lista" : "en validación"}
        </p>
        <span className="text-xs font-medium text-muted">Instalación {modo === "live" ? "LIVE" : "DEMO"}</span>
      </div>
      {vigente && cuentaVigenciaHasta !== undefined ? (
        <p className="text-xs text-muted">Vigencia 24 h hasta {formatoFechaHora(cuentaVigenciaHasta)}</p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>Las credenciales viven solo en el servidor de tu instalación.</span>
        <Link href="/panel/asistente?q=Estado%20del%20sistema%20y%20cuenta%20pey" className="font-semibold text-petroleo hover:underline">
          Diagnosticar con el Agente
        </Link>
      </div>
    </div>
  );
}

function PausaOperativa({ pausados }: { pausados: boolean }) {
  const pausar = useMutation(api.negocio.pausarCobros);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, setPendiente] = useState(false);

  async function cambiar() {
    setPendiente(true);
    setError(null);
    try {
      await pausar({ pausados: !pausados });
    } catch (causa) {
      setError(mensajeDeError(causa));
    } finally {
      setPendiente(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">Pausa operativa</h3>
        <span
          className={
            pausados
              ? "inline-flex items-center rounded-full bg-[#FFF4EB] px-3 py-0.5 text-xs font-semibold text-[#7A3500]"
              : "inline-flex items-center rounded-full bg-[#E7F6EE] px-3 py-0.5 text-xs font-semibold text-[#166534]"
          }
        >
          {pausados ? "Pausados" : "Activos"}
        </span>
      </div>
      <p className="text-sm leading-relaxed text-muted">
        {pausados
          ? "No se pueden crear cobros nuevos. Los que ya existen se siguen verificando."
          : "Puedes crear cobros. Si pausas, los que ya existen se siguen verificando."}
      </p>
      {error ? <MensajeOperacion texto={error} /> : null}
      <div>
        <Button type="button" variant="outline" className="min-h-11 w-full sm:w-auto" disabled={pendiente} onClick={() => void cambiar()}>
          {pendiente ? "Guardando…" : pausados ? "Reanudar cobros" : "Pausar cobros"}
        </Button>
      </div>
    </div>
  );
}

async function guardarPerfil(args: {
  nombre: string;
  giro: Giro;
  color: ColorMarca;
  actualizar: (args: { nombre: string; giro: Giro; colorMarca: ColorMarca }) => Promise<{ ok: boolean }>;
  setError: (valor: string | null) => void;
  setGuardado: (valor: boolean) => void;
  setPendiente: (valor: boolean) => void;
}) {
  args.setError(null);
  args.setGuardado(false);
  const recortado = sanitizarTexto(args.nombre, NOMBRE_NEGOCIO_MAX);
  if (recortado.length === 0 || textoExcede(args.nombre)) {
    args.setError("El nombre es obligatorio y no puede pasar de 40 caracteres.");
    return;
  }
  args.setPendiente(true);
  try {
    await args.actualizar({ nombre: recortado, giro: args.giro, colorMarca: args.color });
    args.setGuardado(true);
  } catch (fallo) {
    args.setError(mensajeDeError(fallo));
  } finally {
    args.setPendiente(false);
  }
}

function textoExcede(valor: string): boolean {
  return sanitizarTexto(valor, 10_000).length > NOMBRE_NEGOCIO_MAX;
}
