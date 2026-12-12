"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Starts revealed so server HTML and browsers without JavaScript stay readable.
 * With motion allowed, blocks still below the fold fade in once and then keep transform: none.
 */
export function RevelarScroll({
  children,
  className,
  retrasoMs = 0,
}: {
  children: ReactNode;
  className?: string;
  retrasoMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [revelado, setRevelado] = useState(true);

  useEffect(() => {
    const nodo = ref.current;
    if (!nodo || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) {
          setRevelado(true);
          observador.disconnect();
          return;
        }
        setRevelado(false);
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.14 },
    );
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-revelado={revelado ? "si" : "no"}
      className={cn("revelar-scroll", className)}
      style={retrasoMs > 0 ? { transitionDelay: revelado ? `${retrasoMs}ms` : "0ms" } : undefined}
    >
      {children}
    </div>
  );
}
