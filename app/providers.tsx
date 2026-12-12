"use client";

import { ClerkProvider, useAuth } from "@clerk/react";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { createContext, useContext, type ReactNode } from "react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL || "https://placeholder.convex.cloud";
const convex = new ConvexReactClient(convexUrl);
// The owner client waits for the first token without holding back payer queries.
const convexDueno = new ConvexReactClient(convexUrl, { expectAuth: true });
const ClerkActivoContext = createContext(false);

type Props = Readonly<{ children: ReactNode }>;

export function useClerkActivo(): boolean {
  return useContext(ClerkActivoContext);
}

export function Providers({ children }: Props) {
  return <ConvexProvider client={convex}>{children}</ConvexProvider>;
}

const LOCALIZACION_CLERK = {
  locale: "es-MX",
  signIn: {
    start: {
      title: "Inicia sesión en PAYVRO",
      subtitle: "para continuar a PAYVRO",
    },
    emailCode: {
      title: "Revisa tu correo",
      subtitle: "para continuar a PAYVRO",
    },
    password: {
      title: "Escribe tu contraseña",
      subtitle: "para continuar a PAYVRO",
    },
  },
  signUp: {
    start: {
      title: "Crea tu cuenta en PAYVRO",
      subtitle: "para continuar a PAYVRO",
    },
    emailCode: {
      title: "Verifica tu correo",
      subtitle: "para continuar a PAYVRO",
    },
  },
};

export function ProveedorClerk({ children }: Props) {
  return (
    <ClerkProvider
      publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
      signInUrl="/entrar"
      afterSignOutUrl="/"
      signUpUrl="/entrar"
      localization={LOCALIZACION_CLERK}
    >
      <ClerkActivoContext.Provider value={true}>{children}</ClerkActivoContext.Provider>
    </ClerkProvider>
  );
}

export function ProveedorDueno({ children }: Props) {
  return (
    <ProveedorClerk>
      <ConvexProviderWithClerk client={convexDueno} useAuth={useAuth}>
        {children}
      </ConvexProviderWithClerk>
    </ProveedorClerk>
  );
}
