import { SignIn } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { PaisajePayvro } from "@/components/paisaje-payvro";
import { ProveedorClerk } from "../../providers";

export default async function EntrarPage() {
  await connection();
  const disponible = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY;
  return (
    <div className="relative min-h-screen bg-[#F7F5F0] text-ink">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[min(42vh,420px)]" aria-hidden="true">
        <PaisajePayvro prefijo="entrar" />
      </div>
      <header className="relative z-10 mx-auto flex w-full max-w-lg justify-center px-6 pt-10">
        <Link href="/" className="inline-flex min-h-11 items-center">
          <Image
            src="/brand/payvro-logo-claro.svg"
            alt="PAYVRO"
            width={148}
            height={30}
            className="h-[30px] w-auto"
            priority
          />
        </Link>
      </header>
      <main className="relative z-10 mx-auto flex w-full max-w-lg flex-col items-center gap-4 px-6 pt-6 pb-28">
        <h1 className="text-center font-display text-[1.75rem] font-semibold tracking-[-0.03em] text-ink">
          Entrar al panel
        </h1>
        <p className="text-center text-base text-muted">Accede a tu panel de cobros verificados</p>
        {disponible ? (
          <ProveedorClerk>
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
          </ProveedorClerk>
        ) : (
          <p className="text-center">El acceso al panel todavía no está configurado.</p>
        )}
      </main>
    </div>
  );
}
