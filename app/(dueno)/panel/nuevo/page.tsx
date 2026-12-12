import { FormaNuevoCobro } from "@/components/forma-nuevo-cobro";
import { CONCEPTO_MAX, limpiarEntradaMonto, sanitizarTexto } from "@/lib/sanitizar";

export default async function NuevoCobroPage({
  searchParams,
}: {
  searchParams: Promise<{ concepto?: string | string[]; monto?: string | string[] }>;
}) {
  const params = await searchParams;
  const concepto = typeof params.concepto === "string" ? sanitizarTexto(params.concepto, CONCEPTO_MAX) : "";
  const montoRaw = typeof params.monto === "string" ? params.monto : "";
  const monto = limpiarEntradaMonto(montoRaw);
  return <FormaNuevoCobro conceptoInicial={concepto} montoInicial={monto} />;
}
