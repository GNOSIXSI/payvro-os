"use client";

import { ConvexError } from "convex/values";
import { useMutation, useQuery } from "convex/react";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import { PantallaCarga } from "@/components/carga-payvro";
import { api } from "@/convex/_generated/api";
import { HAY_CONVEX } from "@/lib/hay-convex";

const AVISO_AUSENTE = "El negocio todavía no está configurado.";

export function AsegurarNegocio({ children }: { children: ReactNode }) {
  const [listo, setListo] = useState(!HAY_CONVEX);
  const marcar = useCallback(() => setListo(true), []);
  if (!HAY_CONVEX || listo) {
    return children;
  }
  return (
    <LimiteNegocio>
      <SondaNegocio onListo={marcar} />
    </LimiteNegocio>
  );
}

type EstadoLimite = { error: Error | null; intentos: number };

class LimiteNegocio extends Component<{ children: ReactNode }, EstadoLimite> {
  state: EstadoLimite = { error: null, intentos: 0 };

  static getDerivedStateFromError(error: Error): Pick<EstadoLimite, "error"> {
    return { error };
  }

  private reintentar = () => {
    this.setState((estado) => ({ error: null, intentos: estado.intentos + 1 }));
  };

  render() {
    const { error, intentos } = this.state;
    if (error && esNegocioAusente(error) && intentos < 1) {
      return <PrepararDemo onListo={this.reintentar} />;
    }
    if (error && esNegocioAusente(error)) {
      return <PantallaCarga mensaje="No se pudo preparar el negocio de práctica." error />;
    }
    if (error) {
      return <PantallaCarga mensaje="No se pudo cargar la cuenta." error />;
    }
    return this.props.children;
  }
}

function SondaNegocio({ onListo }: { onListo: () => void }) {
  const negocio = useQuery(api.negocio.obtener, {});
  useEffect(() => {
    if (negocio) onListo();
  }, [negocio, onListo]);
  return <PantallaCarga mensaje="Preparando la cuenta de práctica…" />;
}

function PrepararDemo({ onListo }: { onListo: () => void }) {
  const preparar = useMutation(api.negocio.preparar);
  useEffect(() => {
    let vivo = true;
    void preparar({})
      .then(() => {
        if (vivo) onListo();
      })
      .catch(() => {
        if (vivo) onListo();
      });
    return () => {
      vivo = false;
    };
  }, [preparar, onListo]);
  return <PantallaCarga mensaje="Preparando la cuenta de práctica…" />;
}

function esNegocioAusente(error: Error): boolean {
  if (error instanceof ConvexError && datosDeAusente(error.data)) {
    return true;
  }
  return error.message.includes(AVISO_AUSENTE);
}

function datosDeAusente(data: unknown): boolean {
  if (typeof data !== "object" || data === null) return false;
  if (!("codigo" in data) || !("mensaje" in data)) return false;
  return data.codigo === "NO_ENCONTRADO" && data.mensaje === AVISO_AUSENTE;
}
