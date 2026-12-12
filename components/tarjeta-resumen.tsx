import type { ReactNode } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function TarjetaResumen({
  titulo,
  valor,
  destacado = false,
  pie,
}: {
  titulo: string;
  valor: ReactNode;
  destacado?: boolean;
  pie?: ReactNode;
}) {
  return (
    <Card className={cn(destacado ? "border-[#E39652] bg-[#FFF8F1]" : undefined)}>
      <CardHeader className="gap-2">
        <CardDescription className={cn(destacado ? "font-medium text-[#7A3500]" : undefined)}>
          {titulo}
        </CardDescription>
        <CardTitle className={cn("font-display text-2xl font-bold tracking-tight tabular-nums", destacado ? "text-[#7A3500]" : "text-ink")}>
          {valor}
        </CardTitle>
        {pie ? <div className="pt-1 text-xs text-muted">{pie}</div> : null}
      </CardHeader>
    </Card>
  );
}
