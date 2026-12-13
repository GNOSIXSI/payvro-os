"use client";

import { SignIn } from "@clerk/nextjs";
import { useAuth } from "@clerk/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CargaAcceso, CargaPayvro } from "@/components/carga-payvro";

const APARIENCIA_CLERK = {
  variables: {
    colorPrimary: "#076B76",
    colorForeground: "#142B3B",
    colorBackground: "#FFFFFF",
    borderRadius: "1rem",
  },
  elements: {
    cardBox: {
      boxShadow: "0 24px 60px -28px rgba(12, 20, 26, 0.22)",
      border: "1px solid #E3DFD3",
      borderRadius: "1rem",
    },
    footer: { display: "none" },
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
      <div className="fixed inset-0 z-50 overflow-hidden bg-[#F7F5F0]">
        <CargaPayvro mensaje="Abriendo PAYVRO…" />
      </div>
    );
  }

  return (
    <div className="relative min-h-[30rem] w-full">
      {!isLoaded ? (
        <div className="absolute inset-x-0 top-16 z-10 flex justify-center">
          <CargaAcceso />
        </div>
      ) : null}
      <div
        className={
          isLoaded
            ? "payvro-entrar-tarjeta flex w-full justify-center"
            : "pointer-events-none flex w-full justify-center opacity-0"
        }
        aria-hidden={isLoaded ? undefined : true}
      >
        <SignIn routing="hash" forceRedirectUrl="/panel" appearance={APARIENCIA_CLERK} />
      </div>
    </div>
  );
}
