"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

export const ESPERA_SALIDA_MS = 4000;

export function PantallaCarga({
  mensaje,
  error = false,
  mostrarSalida = false,
  esperaSalidaMs = ESPERA_SALIDA_MS,
  onReintentar,
}: {
  mensaje: string;
  error?: boolean;
  mostrarSalida?: boolean;
  esperaSalidaMs?: number;
  onReintentar?: () => void;
}) {
  const [tiempoCumplido, setTiempoCumplido] = useState(false);

  useEffect(() => {
    if (error || mostrarSalida) return;
    const temporizador = window.setTimeout(() => {
      setTiempoCumplido(true);
    }, esperaSalidaMs);
    return () => window.clearTimeout(temporizador);
  }, [error, mostrarSalida, esperaSalidaMs]);

  const conSalida = error || mostrarSalida || tiempoCumplido;

  function reintentar() {
    if (onReintentar) {
      onReintentar();
      return;
    }
    window.location.reload();
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-paper px-6 py-12">
      <div
        role={error ? "alert" : "status"}
        className="payvro-entrada flex max-w-sm flex-col items-center gap-4 text-center"
      >
        <Image
          src="/brand/payvro-isotipo-color.svg"
          alt=""
          aria-hidden="true"
          width={40}
          height={40}
          priority
          className={error ? "size-10 shrink-0 opacity-75" : "payvro-isotipo-pulso size-10 shrink-0"}
        />
        <p className="text-sm font-medium text-ink">{mensaje}</p>
        {conSalida ? (
          <div className="payvro-entrada mt-1 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={reintentar}
              className="payvro-btn inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-ink/25 bg-white px-4 text-sm font-semibold text-ink hover:border-ink"
            >
              Reintentar
            </button>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center px-3 text-sm font-semibold text-petroleo hover:underline"
            >
              Volver al inicio
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function CargaPayvro({ mensaje = "Preparando tu panel…" }: { mensaje?: string }) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F7F5F0] px-6 py-12">
      <div role="status" className="payvro-entrar-tarjeta flex max-w-sm flex-col items-center gap-6 text-center">
        <Image
          src="/brand/payvro-isotipo-color.svg"
          alt=""
          aria-hidden="true"
          width={48}
          height={48}
          priority
          className="payvro-isotipo-pulso size-12 shrink-0"
        />
        <p className="text-sm font-medium text-[#142B3B]">{mensaje}</p>
        <div className="h-0.5 w-28 overflow-hidden rounded-full bg-[#142B3B]/10" aria-hidden="true">
          <div
            className="payvro-progreso h-full w-full rounded-full"
            style={{ backgroundImage: "linear-gradient(90deg, #00B8B2, #EF006D, #FFC400, #FF7900)" }}
          />
        </div>
      </div>
    </div>
  );
}

export function CargaAcceso() {
  return (
    <div role="status" className="flex flex-col items-center">
      <p className="sr-only">Cargando acceso…</p>
      <span aria-hidden="true" className="payvro-carga-minima" />
    </div>
  );
}

export function CargaSeccion({ mensaje }: { mensaje: string }) {
  return (
    <div
      role="status"
      className="payvro-entrada flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-line/70 bg-white/70 px-6 py-12 text-center"
    >
      <Image
        src="/brand/payvro-isotipo-color.svg"
        alt=""
        aria-hidden="true"
        width={32}
        height={32}
        className="payvro-isotipo-pulso size-8 shrink-0"
      />
      <p className="text-sm font-medium text-muted">{mensaje}</p>
    </div>
  );
}
