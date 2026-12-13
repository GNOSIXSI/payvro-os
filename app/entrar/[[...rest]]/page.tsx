import { auth } from "@clerk/nextjs/server";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { EntrarClerk } from "@/components/entrar-clerk";
import { ProveedorClerk } from "../../providers";

export default async function EntrarPage() {
  await connection();
  const disponible = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
  if (disponible) {
    const { userId } = await auth();
    if (userId) {
      redirect("/panel");
    }
  }
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#F7F5F0] px-5 py-16 text-ink">
      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        <Link href="/" className="payvro-entrar-marca inline-flex min-h-11 items-center gap-2.5">
          <Image
            src="/brand/payvro-isotipo-color.svg"
            alt=""
            width={34}
            height={34}
            className="size-[34px] shrink-0"
            priority
          />
          <span className="font-display text-lg font-semibold tracking-[0.14em] text-ink">PAYVRO</span>
        </Link>
        <h1 className="sr-only">Inicia sesión en PAYVRO</h1>
        <div className="mt-8 w-full">
          {disponible ? (
            <ProveedorClerk>
              <EntrarClerk />
            </ProveedorClerk>
          ) : (
            <p className="payvro-entrar-tarjeta text-center text-sm text-muted">
              El acceso al panel todavía no está configurado.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
