import { encode } from "uqr";
import { formatoMXN } from "@/lib/formato";
import { formatoFechaHora } from "@/lib/tiempo";

export type DatosExportCobro = {
  publicId: string;
  folio: number;
  concepto: string;
  montoCentavos: number;
  estadoEtiqueta: string;
  url?: string;
  qrValor?: string;
  bitacora?: ReadonlyArray<{
    secuencia?: number;
    tipo: string;
    en: number;
    estadoDespues?: string;
  }>;
};

export type FilaCortePdf = {
  folio: number;
  concepto: string;
  montoCentavos: number;
  estadoEtiqueta: string;
  creadoEn: number;
};

const ISOTIPO_SVG = `<svg viewBox="0 0 160 160" width="34" height="34" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path fill="#00B8B2" d="M76.43 0H55.71Q52.86 0 52.86 2.86V15.71H40Q37.14 15.71 37.14 18.57V30H27.14Q24.29 30 24.29 32.86V44.29H18.57C7.14 44.29 0 54.29 0 65.71V76.43L52.86 72.14C62.14 71.43 67.86 67.86 70 60.71L76.43 0Z"/>
  <path fill="#EF006D" d="M160 76.43V55.71Q160 52.86 157.14 52.86H144.29V40Q144.29 37.14 141.43 37.14H130V27.14Q130 24.29 127.14 24.29H115.71V18.57C115.71 7.14 105.71 0 94.29 0H83.57L87.86 52.86C88.57 62.14 92.14 67.86 99.29 70L160 76.43Z"/>
  <path fill="#FFC400" d="M83.57 160H104.29Q107.14 160 107.14 157.14V144.29H120Q122.86 144.29 122.86 141.43V130H132.86Q135.71 130 135.71 127.14V115.71H141.43C152.86 115.71 160 105.71 160 94.29V83.57L107.14 87.86C97.86 88.57 92.14 92.14 90 99.29L83.57 160Z"/>
  <path fill="#FF7900" d="M0 83.57V104.29Q0 107.14 2.86 107.14H15.71V120Q15.71 122.86 18.57 122.86H30V132.86Q30 135.71 32.86 135.71H44.29V141.43C44.29 152.86 54.29 160 65.71 160H76.43L72.14 107.14C71.43 97.86 67.86 92.14 60.71 90L0 83.57Z"/>
</svg>`;

export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function folioFormateado(folio: number): string {
  return `#${String(folio).padStart(4, "0")}`;
}

export function generarTextoResumenCobro(datos: DatosExportCobro): string {
  const monto = formatoMXN(datos.montoCentavos);
  const lineas = [
    `Cobro PAYVRO ${folioFormateado(datos.folio)}`,
    `Concepto: ${datos.concepto}`,
    `Monto: ${monto} MXN`,
    `Estado: ${datos.estadoEtiqueta}`,
  ];
  if (datos.url) {
    lineas.push(`Link de pago CoDi: ${datos.url}`);
  }
  return lineas.join("\n");
}

export function generarEnlaceWhatsApp(datos: DatosExportCobro): string {
  const monto = formatoMXN(datos.montoCentavos);
  const cuerpo = datos.url
    ? `Hola, te comparto tu cobro ${folioFormateado(datos.folio)} por "${datos.concepto}" (${monto} MXN). Paga con QR CoDi aquí: ${datos.url}`
    : `Hola, te comparto tu cobro ${folioFormateado(datos.folio)} por "${datos.concepto}" (${monto} MXN) en PAYVRO.`;
  return `https://wa.me/?text=${encodeURIComponent(cuerpo)}`;
}

function qrSvgInline(valor: string): string {
  const qr = encode(valor, { ecc: "M", border: 2 });
  const partes: string[] = [];
  for (let y = 0; y < qr.size; y += 1) {
    const fila = qr.data[y];
    if (!fila) continue;
    for (let x = 0; x < fila.length; x += 1) {
      if (fila[x]) partes.push(`M${x} ${y}h1v1h-1z`);
    }
  }
  return `<svg viewBox="0 0 ${qr.size} ${qr.size}" width="188" height="188" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Código QR CoDi"><rect width="100%" height="100%" fill="#FFFFFF"/><path d="${partes.join("")}" fill="#142B3B"/></svg>`;
}

export function construirHtmlReciboPdf(datos: DatosExportCobro): string {
  const folio = folioFormateado(datos.folio);
  const monto = formatoMXN(datos.montoCentavos);
  const fechaEmision = formatoFechaHora(Date.now());
  const qrBloque = datos.qrValor
    ? `<div class="qr-card">${qrSvgInline(datos.qrValor)}<p class="qr-cap">Escanea con tu app bancaria · CoDi</p></div>`
    : "";
  const filasBitacora = (datos.bitacora ?? [])
    .map(
      (b, i) =>
        `<tr><td class="mono">#${b.secuencia ?? i + 1}</td><td>${escaparHtml(b.tipo)}</td><td>${escaparHtml(b.estadoDespues ?? "—")}</td><td class="mono">${escaparHtml(formatoFechaHora(b.en))}</td></tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="es-MX">
<head>
<meta charset="utf-8"/>
<title>Recibo PAYVRO ${escaparHtml(folio)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Noto Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #142B3B; background: #F7F5F0; padding: 24px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { max-width: 720px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E3DED2; border-radius: 20px; overflow: hidden; }
  .top { background: #F7F5F0; border-bottom: 1px solid #E3DED2; padding: 24px 28px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .brand { display: flex; align-items: center; gap: 12px; font-weight: 800; font-size: 20px; letter-spacing: 0.08em; color: #142B3B; }
  .meta { text-align: right; font-size: 12px; color: #4A5E6B; }
  .meta strong { display: block; font-size: 14px; color: #076B76; }
  .body { padding: 28px; display: grid; grid-template-columns: 1fr auto; gap: 24px; align-items: start; }
  .concepto { font-size: 22px; font-weight: 700; margin: 0 0 8px; }
  .monto { font-size: 40px; font-weight: 800; letter-spacing: -0.02em; margin: 0 0 12px; font-variant-numeric: tabular-nums; }
  .monto span { font-size: 16px; color: #4A5E6B; font-weight: 600; }
  .pill { display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 999px; background: #E6F7EE; color: #146C3B; font-weight: 700; font-size: 13px; border: 1px solid #B6E6CA; }
  .pill i { width: 8px; height: 8px; border-radius: 50%; background: #26A65B; display: inline-block; }
  .detalles { margin-top: 18px; border-top: 1px solid #E3DED2; padding-top: 14px; font-size: 13px; color: #4A5E6B; line-height: 1.7; }
  .detalles b { color: #142B3B; }
  .qr-card { background: #F7F5F0; border: 1px solid #E3DED2; border-radius: 16px; padding: 14px; text-align: center; }
  .qr-cap { margin: 8px 0 0; font-size: 11px; color: #4A5E6B; font-weight: 600; }
  .bitacora { padding: 0 28px 24px; }
  .bitacora h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: #076B76; margin: 0 0 10px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #ECE8DD; }
  th { background: #F7F5F0; color: #4A5E6B; font-weight: 700; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .foot { background: #142B3B; color: #F7F5F0; padding: 14px 28px; display: flex; justify-content: space-between; font-size: 11px; }
  .no-print { text-align: center; margin-bottom: 14px; }
  .no-print button { background: #076B76; color: #fff; border: 0; border-radius: 999px; padding: 10px 22px; font-weight: 700; cursor: pointer; font-size: 14px; }
  @media print { body { background: #fff; padding: 0; } .no-print { display: none; } .sheet { border: 0; border-radius: 0; } }
</style>
</head>
<body>
  <div class="no-print"><button type="button" onclick="window.print()">Guardar / Imprimir PDF</button></div>
  <article class="sheet">
    <header class="top">
      <div class="brand">${ISOTIPO_SVG}<span>PAYVRO</span></div>
      <div class="meta"><strong>Comprobante ${escaparHtml(folio)}</strong>Emitido: ${escaparHtml(fechaEmision)}</div>
    </header>
    <section class="body">
      <div>
        <h1 class="concepto">${escaparHtml(datos.concepto)}</h1>
        <p class="monto">${escaparHtml(monto)} <span>MXN</span></p>
        <span class="pill"><i></i>${escaparHtml(datos.estadoEtiqueta)}</span>
        <div class="detalles">
          <div><b>Referencia pública:</b> <span class="mono">${escaparHtml(datos.publicId)}</span></div>
          <div><b>Método:</b> CoDi QR de monto fijo (verificación directa en banco)</div>
          ${datos.url ? `<div><b>Enlace de cobro:</b> <span class="mono">${escaparHtml(datos.url)}</span></div>` : ""}
        </div>
      </div>
      ${qrBloque}
    </section>
    ${
      filasBitacora
        ? `<section class="bitacora"><h2>Bitácora inmutable de eventos</h2><table><thead><tr><th>Seq</th><th>Evento</th><th>Estado</th><th>Fecha / hora</th></tr></thead><tbody>${filasBitacora}</tbody></table></section>`
        : ""
    }
    <footer class="foot">
      <span>PAYVRO · Hecho en México</span>
      <span>Proyecto independiente · No afiliado a Banxico, CoDi® ni Pey</span>
    </footer>
  </article>
  <script>window.addEventListener("load", function(){ setTimeout(function(){ window.print(); }, 250); });</script>
</body>
</html>`;
}

export function construirHtmlCortePdf(filas: readonly FilaCortePdf[], filtroEtiqueta: string): string {
  const totalCentavos = filas.reduce((acc, f) => acc + f.montoCentavos, 0);
  const fechaEmision = formatoFechaHora(Date.now());
  const rows = filas
    .map(
      (f) =>
        `<tr><td class="mono">${escaparHtml(folioFormateado(f.folio))}</td><td>${escaparHtml(f.concepto)}</td><td>${escaparHtml(f.estadoEtiqueta)}</td><td class="mono">${escaparHtml(formatoFechaHora(f.creadoEn))}</td><td class="mono num">${escaparHtml(formatoMXN(f.montoCentavos))}</td></tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="es-MX">
<head>
<meta charset="utf-8"/>
<title>Reporte de cobros PAYVRO</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Noto Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #142B3B; background: #F7F5F0; padding: 24px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { max-width: 780px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E3DED2; border-radius: 20px; overflow: hidden; }
  .top { background: #F7F5F0; border-bottom: 1px solid #E3DED2; padding: 22px 28px; display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 12px; font-weight: 800; font-size: 20px; letter-spacing: 0.08em; }
  .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; padding: 20px 28px; background: #FAF8F4; border-bottom: 1px solid #E3DED2; }
  .box { background: #fff; border: 1px solid #E3DED2; border-radius: 12px; padding: 12px 14px; }
  .box span { display: block; font-size: 11px; text-transform: uppercase; color: #4A5E6B; font-weight: 700; }
  .box strong { font-size: 20px; color: #142B3B; font-variant-numeric: tabular-nums; }
  .tbl { padding: 20px 28px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid #ECE8DD; }
  th { background: #F7F5F0; color: #4A5E6B; font-weight: 700; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .num { text-align: right; font-weight: 700; }
  .foot { background: #142B3B; color: #F7F5F0; padding: 14px 28px; display: flex; justify-content: space-between; font-size: 11px; }
  .no-print { text-align: center; margin-bottom: 14px; }
  .no-print button { background: #076B76; color: #fff; border: 0; border-radius: 999px; padding: 10px 22px; font-weight: 700; cursor: pointer; font-size: 14px; }
  @media print { body { background: #fff; padding: 0; } .no-print { display: none; } .sheet { border: 0; border-radius: 0; } }
</style>
</head>
<body>
  <div class="no-print"><button type="button" onclick="window.print()">Guardar / Imprimir PDF</button></div>
  <article class="sheet">
    <header class="top">
      <div class="brand">${ISOTIPO_SVG}<span>PAYVRO</span></div>
      <div style="text-align:right;font-size:12px;color:#4A5E6B;"><strong style="display:block;color:#076B76;font-size:14px;">Reporte de cobros CoDi</strong>${escaparHtml(fechaEmision)}</div>
    </header>
    <section class="summary">
      <div class="box"><span>Filtro activo</span><strong>${escaparHtml(filtroEtiqueta)}</strong></div>
      <div class="box"><span>Cobros listados</span><strong>${filas.length}</strong></div>
      <div class="box"><span>Suma del listado</span><strong>${escaparHtml(formatoMXN(totalCentavos))} MXN</strong></div>
    </section>
    <section class="tbl">
      <table>
        <thead><tr><th>Folio</th><th>Concepto</th><th>Estado</th><th>Fecha</th><th class="num">Monto</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="5">Sin cobros en este filtro.</td></tr>`}</tbody>
      </table>
    </section>
    <footer class="foot">
      <span>PAYVRO · Hecho en México</span>
      <span>Verificación directa en banco vía CoDi</span>
    </footer>
  </article>
  <script>window.addEventListener("load", function(){ setTimeout(function(){ window.print(); }, 250); });</script>
</body>
</html>`;
}

function abrirVentanaPdf(html: string): boolean {
  const ventana = window.open("", "_blank", "noopener,noreferrer,width=880,height=920");
  if (!ventana) return false;
  ventana.document.open();
  ventana.document.write(html);
  ventana.document.close();
  return true;
}

export function exportarReciboPdf(datos: DatosExportCobro): boolean {
  return abrirVentanaPdf(construirHtmlReciboPdf(datos));
}

export function exportarCortePdf(filas: readonly FilaCortePdf[], filtroEtiqueta: string): boolean {
  return abrirVentanaPdf(construirHtmlCortePdf(filas, filtroEtiqueta));
}

export function descargarQrPng(datos: { folio: number; concepto: string; montoCentavos: number; qrValor: string }): boolean {
  if (typeof document === "undefined") return false;
  const qr = encode(datos.qrValor, { ecc: "M", border: 2 });
  const W = 900;
  const H = 1120;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  // Warm PAYVRO cream card
  ctx.fillStyle = "#F7F5F0";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#E3DED2";
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // Header brand
  ctx.fillStyle = "#142B3B";
  ctx.font = "800 40px 'Noto Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PAYVRO", W / 2, 108);

  ctx.fillStyle = "#076B76";
  ctx.font = "700 24px 'Noto Sans', sans-serif";
  ctx.fillText(`Cobro CoDi ${folioFormateado(datos.folio)}`, W / 2, 154);

  // Concept & amount
  ctx.fillStyle = "#142B3B";
  ctx.font = "700 32px 'Noto Sans', sans-serif";
  ctx.fillText(datos.concepto.slice(0, 40), W / 2, 224);

  ctx.font = "800 62px 'Noto Sans', sans-serif";
  ctx.fillText(`${formatoMXN(datos.montoCentavos)} MXN`, W / 2, 304);

  // White QR tile
  const qrBox = 560;
  const qrX = (W - qrBox) / 2;
  const qrY = 356;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(qrX, qrY, qrBox, qrBox);
  ctx.strokeStyle = "#E3DED2";
  ctx.lineWidth = 3;
  ctx.strokeRect(qrX, qrY, qrBox, qrBox);

  const pad = 32;
  const cell = (qrBox - pad * 2) / qr.size;
  ctx.fillStyle = "#142B3B";
  for (let y = 0; y < qr.size; y += 1) {
    const fila = qr.data[y];
    if (!fila) continue;
    for (let x = 0; x < fila.length; x += 1) {
      if (fila[x]) {
        ctx.fillRect(qrX + pad + x * cell, qrY + pad + y * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }

  // Footer instructions
  ctx.fillStyle = "#4A5E6B";
  ctx.font = "600 24px 'Noto Sans', sans-serif";
  ctx.fillText("Escanea con tu app bancaria para pagar con CoDi", W / 2, 996);
  ctx.fillStyle = "#076B76";
  ctx.font = "700 20px 'Noto Sans', sans-serif";
  ctx.fillText("Verificación directa en banco · PAYVRO", W / 2, 1044);

  const link = document.createElement("a");
  link.download = `payvro-cobro-${String(datos.folio).padStart(4, "0")}-qr.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  return true;
}
