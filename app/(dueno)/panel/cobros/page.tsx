import { DirectorioCobros } from "@/components/directorio-cobros";

export default async function CobrosPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string | string[] }>;
}) {
  const params = await searchParams;
  const estado = typeof params.estado === "string" ? params.estado : undefined;
  return <DirectorioCobros filtroInicial={estado} />;
}
