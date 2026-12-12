import { EspacioAgente } from "@/components/espacio-agente";
import { PROMPT_AGENTE_MAX, sanitizarTexto } from "@/lib/sanitizar";

export default async function AsistentePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const params = await searchParams;
  const consulta = typeof params.q === "string" ? sanitizarTexto(params.q, PROMPT_AGENTE_MAX) : "";
  return <EspacioAgente consultaInicial={consulta} />;
}
