"use client";

import { SignIn } from "@clerk/nextjs";
import { useAuth } from "@clerk/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CargaPayvro } from "@/components/carga-payvro";

export function EntrarClerk() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace("/panel");
    }
  }, [isLoaded, isSignedIn, router]);

  if (!isLoaded || isSignedIn) {
    return <CargaPayvro />;
  }

  return (
    <SignIn
      routing="path"
      path="/entrar"
      forceRedirectUrl="/panel"
      appearance={{
        variables: {
          colorPrimary: "#076B76",
          colorForeground: "#142B3B",
          colorBackground: "#FFFFFF",
        },
      }}
    />
  );
}
