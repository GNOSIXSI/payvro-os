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
    <Card className={cn("min-h-28 min-w-0 shadow-sm", destacado && "border-[#E39652] bg-[#FFF8F1] dark:border-amber-700 dark:bg-amber-950/40")}>
      <CardHeader className="gap-2">
        <CardDescription className={cn("font-medium", destacado && "text-[#7A3500] dark:text-amber-200")}>
          {titulo}
        </CardDescription>
        <CardTitle className={cn("font-display text-2xl font-bold tracking-tight tabular-nums [overflow-wrap:anywhere]", destacado ? "text-[#7A3500] dark:text-amber-100" : "text-ink")}>
          {valor}
        </CardTitle>
        {pie ? <div className="pt-1 text-xs text-muted">{pie}</div> : null}
      </CardHeader>
    </Card>
  );
}
