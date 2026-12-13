"use client";

import Image from "next/image";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ConfiguraConvex } from "@/components/configura-convex";
import { MensajeOperacion } from "@/components/mensaje-operacion";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { api } from "@/convex/_generated/api";
import { nuevaClave } from "@/lib/clave";
import { HAY_CONVEX } from "@/lib/hay-convex";
import { mensajeDeError } from "@/lib/mensaje-error";
import {
  CONCEPTO_MAX,
  centavosDeMontoCobro,
  filtrarTextoEntrada,
  limpiarEntradaMonto,
  motivoMontoCobro,
  sanitizarTexto,
} from "@/lib/sanitizar";

const ESPERA_QR_MS = 900;

export function FormaNuevoCobro({
  conceptoInicial = "",
  montoInicial = "",
}: {
  conceptoInicial?: string;
  montoInicial?: string;
}) {
  const router = useRouter();
  const crear = useMutation(api.cobros.crear);
  const [clave] = useState(nuevaClave);
  const [concepto, setConcepto] = useState(() => filtrarTextoEntrada(conceptoInicial, CONCEPTO_MAX));
  const [monto, setMonto] = useState(() => limpiarEntradaMonto(montoInicial));
  const [error, setError] = useState<string | null>(null);
  const [pendiente, setPendiente] = useState(false);
  const [generando, setGenerando] = useState(false);

  const prellenado = conceptoInicial.length > 0 || montoInicial.length > 0;
  const motivo = monto.length > 0 ? motivoMontoCobro(monto) : null;

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    const conceptoListo = sanitizarTexto(concepto, CONCEPTO_MAX);
    const montoCentavos = centavosDeMontoCobro(monto);
    if (montoCentavos === null) {
      setError(
        motivoMontoCobro(monto) === "alto"
          ? "El máximo CoDi es $8,000.00 MXN."
          : "Escribe un monto entre $0.01 y $8,000.00 MXN.",
      );
      return;
    }
    if (conceptoListo.length === 0) {
      setError("El concepto es obligatorio y no puede pasar de 40 caracteres.");
      return;
    }
    setPendiente(true);
    try {
      const creado = await crear({ claveIdempotencia: clave, concepto: conceptoListo, montoCentavos });
      setGenerando(true);
      await esperaVisual(ESPERA_QR_MS);
      router.push(`/panel/cobros/${publicIdCreado(creado)}`);
    } catch (fallo) {
      setError(mensajeDeError(fallo));
      setPendiente(false);
      setGenerando(false);
    }
  }

  if (!HAY_CONVEX) {
    return <ConfiguraConvex />;
  }

  if (generando) {
    return (
      <div className="mx-auto flex min-h-[420px] w-full max-w-lg items-center justify-center">
        <div role="status" className="payvro-entrada flex flex-col items-center gap-4 text-center">
          <Image
            src="/brand/payvro-isotipo-color.svg"
            alt=""
            aria-hidden="true"
            width={56}
            height={56}
            priority
            className="payvro-isotipo-pulso size-14"
          />
          <p className="font-display text-lg font-semibold text-ink">Generando QR CoDi…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-lg flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Nuevo cobro</h1>
        <p className="mt-1 text-sm text-muted">Un QR CoDi de monto fijo. El concepto cabe en 40 caracteres.</p>
      </div>

      {prellenado ? (
        <p className="rounded-xl border border-[#B9E4E1] bg-[#E8F8F7] px-4 py-3 text-sm text-[#04575F]" role="status">
          Borrador prellenado desde el Agente. Revisa el concepto y el monto antes de emitir el QR CoDi.
        </p>
      ) : null}

      <form className="flex min-w-0 flex-col gap-6 rounded-2xl border border-line bg-tarjeta p-4 shadow-sm sm:p-6" onSubmit={(evento) => void enviar(evento)}>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <Label htmlFor="concepto">Concepto</Label>
            <span className="text-xs tabular-nums text-muted">{concepto.length}/40</span>
          </div>
          <input
            id="concepto"
            name="concepto"
            maxLength={CONCEPTO_MAX}
            value={concepto}
            onChange={(evento) => setConcepto(filtrarTextoEntrada(evento.target.value, CONCEPTO_MAX))}
            required
            className="flex min-h-11 w-full min-w-0 rounded-md border border-line bg-white px-3 py-2 text-base text-ink shadow-sm outline-none transition-colors focus:border-ink/45"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="monto">Monto</Label>
          <div className="flex min-h-11 items-center rounded-md border border-line bg-white shadow-sm transition-colors focus-within:border-ink/45">
            <span className="pl-3 text-base font-semibold text-muted" aria-hidden="true">$</span>
            <input
              id="monto"
              name="monto"
              aria-describedby="rango-monto"
              inputMode="decimal"
              autoComplete="off"
              value={monto}
              onChange={(evento) => setMonto(limpiarEntradaMonto(evento.target.value))}
              required
              className="min-h-11 w-full min-w-0 flex-1 bg-transparent px-2 text-xl font-semibold text-ink tabular-nums outline-none"
            />
            <span className="pr-3 text-xs font-semibold tracking-wide text-muted">MXN</span>
          </div>
          <p id="rango-monto" className="text-xs text-muted">$0.01 – $8,000.00 MXN · límite oficial CoDi</p>
          {motivo === "bajo" ? (
            <p className="text-sm font-medium text-[#7A3500] dark:text-amber-200" role="status">El mínimo es $0.01 MXN.</p>
          ) : null}
          {motivo === "alto" ? (
            <p className="text-sm font-medium text-[#7A3500] dark:text-amber-200" role="status">El máximo CoDi es $8,000.00 MXN.</p>
          ) : null}
        </div>
        {error ? <MensajeOperacion texto={error} /> : null}
        <Button type="submit" disabled={pendiente} className="min-h-11">
          {pendiente ? "Creando…" : "Crear cobro"}
        </Button>
      </form>
    </div>
  );
}

function publicIdCreado(resultado: unknown): string {
  if (typeof resultado === "object" && resultado !== null && "publicId" in resultado) {
    const id = (resultado as { publicId: unknown }).publicId;
    if (typeof id === "string" && id.length > 0) {
      return id;
    }
  }
  throw new Error("No se pudo abrir el cobro.");
}

function esperaVisual(ms: number): Promise<void> {
  if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return Promise.resolve();
  }
  return new Promise((resolver) => {
    window.setTimeout(resolver, ms);
  });
}
