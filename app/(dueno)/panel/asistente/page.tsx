import { EspacioAgente } from "@/components/espacio-agente";

export default async function AsistentePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const params = await searchParams;
  const consulta = typeof params.q === "string" ? params.q.trim().slice(0, 500) : "";
  return <EspacioAgente consultaInicial={consulta} />;
}
