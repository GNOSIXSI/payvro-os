import { FormaNuevoCobro } from "@/components/forma-nuevo-cobro";

export default async function NuevoCobroPage({
  searchParams,
}: {
  searchParams: Promise<{ concepto?: string | string[]; monto?: string | string[] }>;
}) {
  const params = await searchParams;
  const concepto = typeof params.concepto === "string" ? params.concepto.trim().slice(0, 140) : "";
  const montoRaw = typeof params.monto === "string" ? params.monto.trim() : "";
  const monto = /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?$/.test(montoRaw) ? montoRaw : "";
  return <FormaNuevoCobro conceptoInicial={concepto} montoInicial={monto} />;
}
