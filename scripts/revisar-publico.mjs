// Falla si el repositorio público contiene rastros internos: rutas de máquinas de trabajo,
// enlaces de sesión de agentes o trailers de sesión en los commits nuevos.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const patrones = [
  { nombre: "ruta de Linux de una cuenta", re: /\/home\/[a-z_][a-z0-9_-]*\//i },
  { nombre: "ruta de Windows de una cuenta", re: /[A-Za-z]:(\\|\/)+Users(\\|\/)/i },
  { nombre: "carpeta interna de encargos", re: /(^|[\s"'`(/~])encargos\//i },
  { nombre: "enlace de sesión de agente", re: /claude\.ai\/code/i },
  { nombre: "trailer de sesión", re: /^\s*Claude-Session\s*:/im },
];
// AGENTS.md prohíbe estos trailers en commits y cuerpos de PR.
const patronesCommit = [
  { nombre: "trailer Co-Authored-By", re: /^\s*Co-Authored-By\s*:/im },
  { nombre: "marca de generación", re: /generated with/i },
];
const propios = new Set(["scripts/revisar-publico.mjs", "tests/scripts/publico.test.ts"]);

function git(args, cwd) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr.trim()}`);
  return r.stdout;
}

export function revisarArchivos(cwd) {
  const hallazgos = [];
  for (const ruta of git(["ls-files", "-z"], cwd).split("\0").filter(Boolean)) {
    if (propios.has(ruta)) continue;
    let texto;
    try { texto = readFileSync(`${cwd}/${ruta}`); } catch { continue; }
    if (texto.includes(0)) continue;
    const lineas = texto.toString("utf8").split("\n");
    lineas.forEach((linea, i) => {
      for (const p of patrones) if (p.re.test(linea)) hallazgos.push(`${ruta}:${i + 1}: ${p.nombre}`);
    });
  }
  return hallazgos;
}

export function revisarCommits(cwd, base = "origin/main") {
  try { git(["rev-parse", "--verify", "--quiet", base], cwd); } catch {
    // En CI no hay excusa: sin origin/main el chequeo quedaría apagado sin avisar.
    if (process.env.CI) return { omitido: false, hallazgos: [`no existe ${base}: no se pueden revisar los commits`] };
    return { omitido: true, hallazgos: [] };
  }
  const hallazgos = [];
  const registros = git(["log", "--format=%H%x01%B%x02", `${base}..HEAD`], cwd).split("\x02").map((r) => r.trim()).filter(Boolean);
  for (const registro of registros) {
    const [sha, cuerpo = ""] = registro.split("\x01");
    const prohibidos = [...patrones, ...patronesCommit].filter((p) => p.re.test(cuerpo));
    if (prohibidos.length > 0) {
      hallazgos.push(`commit ${sha.slice(0, 7)}: ${prohibidos.map((p) => p.nombre).join(", ")}`);
    }
  }
  return { omitido: false, hallazgos };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cwd = process.cwd();
  const archivos = revisarArchivos(cwd);
  const commits = revisarCommits(cwd);
  const todos = [...archivos, ...commits.hallazgos];
  if (commits.omitido) console.log("aviso: sin origin/main, no se revisaron los trailers de los commits");
  if (todos.length > 0) {
    console.error("Rastros internos en el repositorio público:");
    for (const h of todos) console.error(`  ${h}`);
    process.exit(1);
  }
  console.log("publico: sin rutas internas, enlaces de sesión ni trailers de sesión");
}
