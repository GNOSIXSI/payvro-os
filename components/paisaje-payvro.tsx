type PaisajePayvroProps = {
  prefijo: string;
};

const CRESTA_BRUMA =
  "M0 292 C150 274 230 236 360 250 C510 266 570 220 720 234 C890 250 960 208 1120 226 C1260 240 1360 268 1440 280 L1440 520 L0 520 Z";

const CRESTA_LEJANA =
  "M0 338 C120 316 188 262 292 278 C392 294 448 236 568 250 C700 266 756 214 888 232 C1032 252 1088 206 1224 228 C1324 244 1384 286 1440 304 L1440 520 L0 520 Z";

const CRESTA_MEDIA =
  "M0 402 C78 376 132 328 196 344 C268 362 304 314 372 300 C452 284 496 332 572 350 C656 370 704 318 784 304 C868 290 916 336 1004 352 C1096 370 1144 324 1228 312 C1316 300 1368 346 1440 362 L1440 520 L0 520 Z";

const CRESTA_CERCANA =
  "M0 458 C64 436 108 400 168 414 C232 430 268 392 332 382 C408 370 452 416 528 434 C612 454 660 408 736 394 C816 380 864 422 952 436 C1048 452 1096 410 1172 398 C1256 386 1304 428 1372 442 C1408 450 1428 456 1440 460 L1440 520 L0 520 Z";

export function PaisajePayvro({ prefijo }: PaisajePayvroProps) {
  const sol = `${prefijo}-sol`;
  const lago = `${prefijo}-lago`;
  const reflejo = `${prefijo}-reflejo`;
  const mascara = `${prefijo}-mascara`;

  return (
    <div className="relative h-full w-full">
      <svg
        viewBox="0 0 1440 640"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 block h-full w-full"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id={sol} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--paisaje-sol-nucleo)" stopOpacity="0.95" />
            <stop offset="28%" stopColor="var(--paisaje-sol)" stopOpacity="0.55" />
            <stop offset="62%" stopColor="var(--paisaje-sol)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--paisaje-sol)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={lago} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--paisaje-lago-a)" />
            <stop offset="42%" stopColor="var(--paisaje-lago-b)" />
            <stop offset="100%" stopColor="var(--paisaje-lago-c)" />
          </linearGradient>
          <linearGradient id={reflejo} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--paisaje-reflejo)" stopOpacity="0.42" />
            <stop offset="38%" stopColor="var(--paisaje-reflejo)" stopOpacity="0.08" />
            <stop offset="100%" stopColor="var(--paisaje-reflejo)" stopOpacity="0" />
          </linearGradient>
          <mask id={mascara}>
            <rect x="0" y="500" width="1440" height="140" fill={`url(#${reflejo})`} />
          </mask>
        </defs>

        <g className="payvro-aves" fill="none" stroke="var(--paisaje-ave)" strokeWidth="1.7" strokeLinecap="round" opacity="0.5">
          <path d="M118 86c10-8 16-8 26 0" />
          <path d="M158 78c8-6 13-6 20 0" />
        </g>
        <g className="payvro-aves-lentas" fill="none" stroke="var(--paisaje-ave)" strokeWidth="1.7" strokeLinecap="round" opacity="0.38">
          <path d="M980 64c9-7 15-7 24 0" />
          <path d="M1020 72c7-5 11-5 18 0" />
        </g>

        <g transform="translate(0 64)">
          <g className="payvro-haz">
            <ellipse cx="812" cy="248" rx="340" ry="150" fill={`url(#${sol})`} opacity="0.85" />
          </g>
          <g className="payvro-sol">
            <ellipse cx="812" cy="248" rx="250" ry="108" fill={`url(#${sol})`} />
            <circle cx="812" cy="236" r="22" fill="var(--paisaje-sol-nucleo)" opacity="0.9" />
          </g>

          <path d={CRESTA_BRUMA} fill="var(--paisaje-lejana)" opacity={0.1} />
          <path d={CRESTA_LEJANA} fill="var(--paisaje-lejana)" style={{ opacity: "var(--paisaje-lejana-op)" }} />
          <path d={CRESTA_MEDIA} fill="var(--paisaje-media)" style={{ opacity: "var(--paisaje-media-op)" }} />

          <g className="payvro-niebla" fill="var(--paisaje-niebla)">
            <ellipse cx="390" cy="360" rx="240" ry="26" style={{ opacity: "var(--paisaje-niebla-1)" }} />
            <ellipse cx="860" cy="336" rx="280" ry="22" style={{ opacity: "var(--paisaje-niebla-2)" }} />
          </g>
          <g className="payvro-niebla-lenta" fill="var(--paisaje-niebla)">
            <ellipse cx="1120" cy="372" rx="220" ry="20" style={{ opacity: "var(--paisaje-niebla-3)" }} />
            <ellipse cx="220" cy="390" rx="180" ry="16" style={{ opacity: "var(--paisaje-niebla-4)" }} />
          </g>

          <path d={CRESTA_CERCANA} fill="var(--paisaje-cerca)" />
        </g>

        <rect x="0" y="500" width="1440" height="140" fill={`url(#${lago})`} />
        <g mask={`url(#${mascara})`} opacity="0.55">
          <g transform="translate(0 1000) scale(1 -1) translate(0 64)">
            <path d={CRESTA_MEDIA} fill="var(--paisaje-reflejo)" opacity="0.65" />
            <path d={CRESTA_CERCANA} fill="var(--paisaje-reflejo)" />
          </g>
        </g>
        <ellipse cx="812" cy="548" rx="70" ry="18" fill="var(--paisaje-sol)" opacity="0.22" />
        <path d="M0 501 H1440" stroke="var(--paisaje-niebla)" strokeOpacity="0.35" strokeWidth="1.5" />
        <path
          d="M180 528 C 320 522, 460 534, 640 526"
          fill="none"
          stroke="var(--paisaje-niebla)"
          strokeOpacity="0.18"
          strokeWidth="1.25"
        />
      </svg>
      <svg
        viewBox="0 0 120 280"
        preserveAspectRatio="xMinYMax meet"
        className="absolute bottom-0 left-0 h-[88%] w-[18%] max-w-28"
        aria-hidden="true"
        focusable="false"
      >
        <Cipres x={58} yBase={268} altura={230} />
      </svg>
      <svg
        viewBox="0 0 150 280"
        preserveAspectRatio="xMaxYMax meet"
        className="absolute right-0 bottom-0 h-[82%] w-[22%] max-w-36"
        aria-hidden="true"
        focusable="false"
      >
        <Cipres x={46} yBase={266} altura={150} opacidad={0.72} />
        <Cipres x={108} yBase={270} altura={214} />
      </svg>
    </div>
  );
}

function Cipres({
  x,
  yBase,
  altura,
  opacidad = 1,
}: {
  x: number;
  yBase: number;
  altura: number;
  opacidad?: number;
}) {
  const punta = yBase - altura;
  const ancho = Math.max(14, altura * 0.11);
  return (
    <g fill="var(--paisaje-arbol)" opacity={opacidad}>
      <path
        d={`M${x} ${punta}
          C${x - ancho * 0.35} ${punta + altura * 0.16}, ${x - ancho} ${punta + altura * 0.34}, ${x - ancho * 0.92} ${punta + altura * 0.5}
          C${x - ancho * 1.35} ${punta + altura * 0.68}, ${x - ancho * 0.72} ${yBase - 6}, ${x - 3} ${yBase}
          L${x + 3} ${yBase}
          C${x + ancho * 0.72} ${yBase - 6}, ${x + ancho * 1.35} ${punta + altura * 0.68}, ${x + ancho * 0.92} ${punta + altura * 0.5}
          C${x + ancho} ${punta + altura * 0.34}, ${x + ancho * 0.35} ${punta + altura * 0.16}, ${x} ${punta} Z`}
      />
    </g>
  );
}
