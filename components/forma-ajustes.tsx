"use client";

import Link from "next/link";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { MensajeOperacion } from "@/components/mensaje-operacion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/convex/_generated/api";
import { colorTextoMarca } from "@/lib/contraste";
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
import { formatoFechaHora } from "@/lib/tiempo";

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
  const [nombre, setNombre] = useState(negocio.nombre);
  const [giro, setGiro] = useState<Giro>(esGiro(negocio.giro) ? negocio.giro : "tienda");
  const [color, setColor] = useState<ColorMarca>(
    esColorMarca(negocio.colorMarca) ? negocio.colorMarca : "#076B76",
  );
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [pendiente, setPendiente] = useState(false);

  const textoPreview = colorTextoMarca(color);
  const etiquetaGiro = GIROS.find((g) => g.valor === giro)?.etiqueta ?? "Negocio";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Ajustes</h1>
        <p className="mt-1 text-sm text-muted">
          Identidad visible para tus clientes, estado de tu cuenta en pey y control operativo de cobros.
        </p>
      </header>

      <section
        aria-labelledby="identidad-titulo"
        className="flex flex-col gap-6 rounded-2xl border border-line bg-white p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="identidad-titulo" className="font-display text-lg font-semibold text-ink">
              Identidad del negocio
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              Así verán tu negocio tus clientes al abrir tu link o QR CoDi.
            </p>
          </div>
          <div
            aria-label="Vista previa de marca en página de pago"
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-xs"
            style={{ backgroundColor: color, color: textoPreview }}
          >
            <span className="max-w-[160px] truncate">{nombre.trim() || "Mi negocio"}</span>
            <span className="opacity-75">· {etiquetaGiro}</span>
          </div>
        </div>

        <CamposPerfil
          nombre={nombre}
          giro={giro}
          color={color}
          onNombre={(v) => {
            setGuardado(false);
            setNombre(v);
          }}
          onGiro={(v) => {
            setGuardado(false);
            setGiro(v);
          }}
          onColor={(v) => {
            setGuardado(false);
            setColor(v);
          }}
        />

        {error ? <MensajeOperacion texto={error} /> : null}
        {guardado ? (
          <p className="text-sm font-medium text-petroleo" role="status">
            Cambios guardados.
          </p>
        ) : null}

        <div className="flex items-center justify-end">
          <Button
            type="button"
            disabled={pendiente}
            onClick={() =>
              void guardarPerfil({ nombre, giro, color, actualizar, setError, setGuardado, setPendiente })
            }
          >
            {pendiente ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      </section>

      <BloqueModo
        modo={negocio.modo}
        cuentaLista={negocio.cuentaLista}
        cuentaVigenciaHasta={negocio.cuentaVigenciaHasta}
      />

      <BloquePausa pausados={negocio.cobrosPausados} />
    </div>
  );
}

function CamposPerfil({
  nombre,
  giro,
  color,
  onNombre,
  onGiro,
  onColor,
}: {
  nombre: string;
  giro: Giro;
  color: ColorMarca;
  onNombre: (valor: string) => void;
  onGiro: (valor: Giro) => void;
  onColor: (valor: ColorMarca) => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="nombre">Nombre</Label>
          <Input
            id="nombre"
            name="nombre"
            maxLength={40}
            value={nombre}
            onChange={(evento) => onNombre(evento.target.value)}
          />
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-ink">Giro</legend>
          <select
            id="giro"
            aria-label="Giro"
            className="min-h-11 rounded-md border border-line bg-white px-3 text-base text-ink"
            value={giro}
            onChange={(evento) => {
              if (esGiro(evento.target.value)) {
                onGiro(evento.target.value);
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
      <MuestrasColor color={color} onColor={onColor} />
    </div>
  );
}

function MuestrasColor({
  color,
  onColor,
}: {
  color: ColorMarca;
  onColor: (valor: ColorMarca) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="text-sm font-medium text-ink">Color</legend>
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

function BloqueModo({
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
    <section
      aria-labelledby="operacion-titulo"
      className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="operacion-titulo" className="font-display text-lg font-semibold text-ink">
          Estado de operación y pey
        </h2>
        <span
          className={
            modo === "live"
              ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-800"
              : "inline-flex items-center gap-1.5 rounded-full bg-yellow px-3 py-0.5 text-xs font-bold text-ink"
          }
        >
          Modo: {modo === "live" ? "LIVE" : "DEMO"}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-paper/60 px-4 py-3 text-sm">
        <div className="flex items-center gap-2 font-medium text-ink">
          <span
            aria-hidden="true"
            className={vigente ? "size-2 rounded-full bg-petroleo" : "size-2 rounded-full bg-orange"}
          />
          <p>Cuenta en pey: {vigente ? "lista" : "en validación"}</p>
        </div>
        {vigente && cuentaVigenciaHasta !== undefined ? (
          <span className="rounded-full border border-[#B9E4E1] bg-[#E8F8F7] px-2.5 py-0.5 text-xs font-semibold text-[#04575F]">
            Vigencia 24 h hasta {formatoFechaHora(cuentaVigenciaHasta)}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>Las credenciales de api.pey.mx viven solo en el servidor de tu instalación.</span>
        <Link
          href="/panel/asistente?q=Estado%20del%20sistema%20y%20cuenta%20pey"
          className="font-semibold text-petroleo hover:underline"
        >
          Diagnosticar con el Agente →
        </Link>
      </div>
    </section>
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
  const recortado = args.nombre.trim();
  if (recortado.length === 0 || recortado.length > 40) {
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

function BloquePausa({ pausados }: { pausados: boolean }) {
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
    <section
      className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6"
      aria-labelledby="pausa-titulo"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="pausa-titulo" className="font-display text-lg font-semibold text-ink">
          Cobros
        </h2>
        <span
          className={
            pausados
              ? "inline-flex items-center gap-1.5 rounded-full border border-[#E39652] bg-[#FFF4EB] px-3 py-0.5 text-xs font-semibold text-[#7A3500]"
              : "inline-flex items-center gap-1.5 rounded-full border border-[#B9E4E1] bg-[#E8F8F7] px-3 py-0.5 text-xs font-semibold text-[#04575F]"
          }
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          {pausados ? "Pausados" : "Activos"}
        </span>
      </div>
      <p className="text-sm leading-relaxed text-muted">
        {pausados
          ? "Cobros pausados: no se pueden crear cobros nuevos. Los que ya existen se siguen verificando."
          : "Cobros activos. Si pausas, no se crean cobros nuevos y los que ya existen se siguen verificando."}
      </p>
      {error ? <MensajeOperacion texto={error} /> : null}
      <div className="flex items-center justify-start">
        <Button type="button" variant="outline" disabled={pendiente} onClick={() => void cambiar()}>
          {pendiente ? "Guardando…" : pausados ? "Reanudar cobros" : "Pausar cobros"}
        </Button>
      </div>
    </section>
  );
}
