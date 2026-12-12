import { SignIn } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { ProveedorClerk } from "../../providers";

export default async function EntrarPage() {
  await connection();
  const disponible = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY;
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-6 px-6 py-12 text-ink">
      <div className="payvro-entrada flex flex-col items-center gap-4">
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
        <h1 className="font-display text-3xl font-semibold">Entrar al panel</h1>
      </div>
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
        <p>El acceso al panel todavía no está configurado.</p>
      )}
    </main>
  );
}
