import Image from "next/image";

export function PantallaCarga({
  mensaje,
  error = false,
}: {
  mensaje: string;
  error?: boolean;
}) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-paper px-6 py-12">
      <div
        role={error ? "alert" : "status"}
        className="payvro-entrada flex max-w-sm flex-col items-center gap-4 text-center"
      >
        <Image
          src="/brand/payvro-isotipo-color.svg"
          alt=""
          aria-hidden="true"
          width={40}
          height={40}
          priority
          className={error ? "size-10 shrink-0 opacity-75" : "payvro-isotipo-pulso size-10 shrink-0"}
        />
        <p className="text-sm font-medium text-ink">{mensaje}</p>
      </div>
    </div>
  );
}

export function CargaSeccion({ mensaje }: { mensaje: string }) {
  return (
    <div
      role="status"
      className="payvro-entrada flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-line/70 bg-white/70 px-6 py-12 text-center"
    >
      <Image
        src="/brand/payvro-isotipo-color.svg"
        alt=""
        aria-hidden="true"
        width={32}
        height={32}
        className="payvro-isotipo-pulso size-8 shrink-0"
      />
      <p className="text-sm font-medium text-muted">{mensaje}</p>
    </div>
  );
}
