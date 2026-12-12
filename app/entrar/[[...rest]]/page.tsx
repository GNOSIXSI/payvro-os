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
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#F7F5F0] px-5 py-12 text-ink">
      <div className="relative z-10 flex w-full max-w-md flex-col items-center gap-6">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2.5">
          <Image
            src="/brand/payvro-isotipo-color.svg"
            alt="PAYVRO"
            width={34}
            height={34}
            className="size-[34px] shrink-0"
            priority
          />
          <span className="font-display text-lg font-semibold tracking-[0.14em] text-ink">PAYVRO</span>
        </Link>
        <h1 className="text-center font-display text-lg font-semibold tracking-tight text-muted">
          Entrar al panel
        </h1>
        {disponible ? (
          <ProveedorClerk>
            <EntrarClerk />
          </ProveedorClerk>
        ) : (
          <p className="text-center text-sm text-muted">El acceso al panel todavía no está configurado.</p>
        )}
      </div>
    </div>
  );
}
