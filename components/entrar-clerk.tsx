"use client";

import { SignIn } from "@clerk/nextjs";
import { useAuth } from "@clerk/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CargaPayvro, CargaSeccion } from "@/components/carga-payvro";

const APARIENCIA_CLERK = {
  variables: {
    colorPrimary: "#076B76",
    colorForeground: "#142B3B",
    colorBackground: "#FFFFFF",
    borderRadius: "1rem",
  },
  elements: {
    cardBox: "shadow-[0_24px_60px_-28px_rgba(12,20,26,0.22)] border border-[#E3DFD3] rounded-2xl",
    footer: "hidden",
  },
};

export function EntrarClerk() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace("/panel");
    }
  }, [isLoaded, isSignedIn, router]);

  if (isLoaded && isSignedIn) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F7F5F0]">
        <CargaPayvro mensaje="Abriendo tu panel…" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[380px] w-full items-center justify-center">
      {!isLoaded ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <CargaSeccion mensaje="Cargando acceso…" />
        </div>
      ) : null}
      <div className={isLoaded ? "opacity-100 transition-opacity duration-200" : "opacity-0"}>
        <SignIn
          routing="hash"
          forceRedirectUrl="/panel"
          appearance={APARIENCIA_CLERK}
        />
      </div>
    </div>
  );
}
