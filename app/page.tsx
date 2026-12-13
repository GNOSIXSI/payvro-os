import type { Metadata } from "next";
import { LandingHome } from "@/components/landing-home";
import { documentosJsonLd, serializarJsonLd } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Page() {
  const documentos = documentosJsonLd(process.env.NEXT_PUBLIC_APP_URL);
  return (
    <>
      {documentos.map((documento) => (
        <script
          key={documento["@type"]}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializarJsonLd(documento) }}
        />
      ))}
      <LandingHome />
    </>
  );
}
