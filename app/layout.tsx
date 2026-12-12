import type { Metadata } from "next";
import { Noto_Sans, Noto_Sans_Display } from "next/font/google";
import type { ReactNode } from "react";
import { PALABRAS_CLAVE, resolverMetadataBase } from "@/lib/seo";
import { Providers } from "./providers";
import "./globals.css";

const notoSans = Noto_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-noto-sans",
});

const notoSansDisplay = Noto_Sans_Display({
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
  variable: "--font-noto-sans-display",
});

const TITULO = "PAYVRO — Cobra con QR CoDi y verifica directo en banco";
const DESCRIPCION =
  "Cobra con QR CoDi de monto fijo y verifica el pago directo en el banco antes de liberar el pedido.";

const SCRIPT_TEMA = `(function(){try{if(localStorage.getItem("payvro_tema")==="oscuro")document.documentElement.classList.add("dark");}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: resolverMetadataBase(process.env.NEXT_PUBLIC_APP_URL),
  title: TITULO,
  description: DESCRIPCION,
  applicationName: "PAYVRO",
  keywords: [...PALABRAS_CLAVE],
  authors: [{ name: "GNOSIX", url: "https://gnosix.io" }],
  creator: "GNOSIX",
  category: "finance",
  alternates: { canonical: "/" },
  openGraph: {
    title: TITULO,
    description: DESCRIPCION,
    url: "/",
    siteName: "PAYVRO",
    locale: "es_MX",
    type: "website",
    images: [{ url: "/media/payvro-os-poster.png", alt: "PAYVRO, cobro con QR CoDi" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITULO,
    description: DESCRIPCION,
    images: ["/media/payvro-os-poster.png"],
  },
  icons: {
    icon: "/brand/payvro-favicon.svg",
    apple: "/brand/payvro-app-icon-claro.svg",
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className={`${notoSans.variable} ${notoSansDisplay.variable}`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
