"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Always stays visible so fast scrolls and screenshots never encounter blank white sections.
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
  return (
    <div
      data-revelado="si"
      className={cn("payvro-entrada", className)}
      style={retrasoMs > 0 ? { animationDelay: `${retrasoMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}
