import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createServer, type Server } from "node:http";
import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const API_KEY = ["sk", "live", "PROCESS_SENTINEL_74e2"].join("_");
const RESPUESTAS = {
  llave: "Llave de pey (sk_live_…): ",
  cuenta: "Id de cuenta bancaria de pey (ULID, opcional; Enter para omitir): ",
  correos: "Correos dueños separados por coma: ",
  issuer: "CLERK_JWT_ISSUER_DOMAIN (origen HTTPS): ",
  publicUrl: "PAYVRO_PUBLIC_URL (opcional, HTTPS sin diagonal final; Enter para omitir): ",
  confirmar: "Para confirmar la escritura, escribe si: ",
};

type ResultadoProceso = {
  codigo: number | null;
  stdout: string;
  stderr: string;
};

async function levantarPey(estado = 200): Promise<{ server: Server; origin: string }> {
  const server = createServer((_request, response) => {
    response.writeHead(estado, { "content-type": "application/json" });
    response.end("{}");
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No se pudo abrir el servidor pey local de prueba.");
  return { server, origin: `http://127.0.0.1:${address.port}` };
}

async function prepararShim(directorio: string): Promise<{ bin: string; registro: string }> {
  const bin = path.join(directorio, "bin");
  await import("node:fs/promises").then(({ mkdir }) => mkdir(bin));
  const registro = path.join(directorio, "npx.jsonl");
  const shim = path.join(bin, "npx-shim.mjs");
  await writeFile(shim, `
import { appendFile } from "node:fs/promises";
const fragmentos = [];
for await (const fragmento of process.stdin) fragmentos.push(fragmento);
const stdin = Buffer.concat(fragmentos).toString("utf8");
const args = process.argv.slice(2);
await appendFile(process.env.PAYVRO_CONFIGURAR_TEST_NPX_LOG, JSON.stringify({ args, stdin }) + "\\n");
if (args[0] === "convex" && args[1] === "env" && args[2] === "get") {
  process.stdout.write("Environment variable not found (on prod deployment fake-capybara-123)\\n");
} else if (args[0] === "convex" && args[1] === "env" && args[2] === "set") {
  process.stdout.write(stdin);
  process.stderr.write(stdin);
} else {
  process.exitCode = 1;
}
`);

  if (process.platform === "win32") {
    await writeFile(path.join(bin, "npx.cmd"), `@echo off\r\nnode "%~dp0npx-shim.mjs" %*\r\n`);
  } else {
    const launcher = path.join(bin, "npx");
    await writeFile(launcher, '#!/bin/sh\nexec node "$(dirname "$0")/npx-shim.mjs" "$@"\n');
    await chmod(launcher, 0o755);
  }
  return { bin, registro };
}

async function ejecutarProceso({
  args = [],
  bin,
  directorio,
  origin,
}: {
  args?: string[];
  bin: string;
  directorio: string;
  origin: string;
}): Promise<ResultadoProceso> {
  const preload = path.join(directorio, "preload.mjs");
  // Test-only seam: redirect the script's fixed api.pey.mx fetch to a local HTTP server.
  // It is loaded only by this child process and is not a runtime option in the product script.
  await writeFile(preload, `
Object.defineProperty(process.stdin, "isTTY", { configurable: true, value: true });
process.stdin.setRawMode = () => process.stdin;
const fetchReal = globalThis.fetch.bind(globalThis);
globalThis.fetch = (input, init) => {
  const source = typeof input === "string" || input instanceof URL ? input : input.url;
  const url = new URL(source);
  if (url.hostname === "api.pey.mx") {
    return fetchReal(new URL(url.pathname + url.search, process.env.PAYVRO_CONFIGURAR_TEST_PEY_ORIGIN), init);
  }
  return fetchReal(input, init);
};
`);

  const env = { ...process.env };
  const pathKey = Object.keys(env).find((key) => key.toLowerCase() === "path") ?? "PATH";
  env[pathKey] = `${bin}${path.delimiter}${env[pathKey] ?? ""}`;
  env.NODE_OPTIONS = [env.NODE_OPTIONS, `--import=${pathToFileURL(preload).href}`].filter(Boolean).join(" ");
  env.PAYVRO_CONFIGURAR_TEST_PEY_ORIGIN = origin;
  env.PAYVRO_CONFIGURAR_TEST_NPX_LOG = path.join(directorio, "npx.jsonl");

  const child: ChildProcessWithoutNullStreams = spawn(process.execPath, ["scripts/configurar.mjs", ...args], {
    cwd: ROOT,
    env,
    stdio: ["pipe", "pipe", "pipe"],
  });
  let stdout = "";
  let stderr = "";
  child.stdout.setEncoding("utf8").on("data", (chunk: string) => { stdout += chunk; });
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => { stderr += chunk; });

  const responder = async (prompt: string, answer: string): Promise<void> => {
    const inicio = Date.now();
    while (!stdout.includes(prompt)) {
      if (child.exitCode !== null || child.signalCode !== null) break;
      if (stderr.includes("No se pudo completar")) {
        child.stdin.end();
        break;
      }
      if (Date.now() - inicio > 5_000) throw new Error(`El proceso no mostró el prompt esperado: ${prompt}\nstdout=${stdout}\nstderr=${stderr}`);
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    if (stdout.includes(prompt)) {
      try {
        child.stdin.write(`${answer}\n`);
      } catch {
        // The baseline readline bug can exit just after rendering the prompt.
      }
    }
  };
  const esperarCierre = new Promise<number | null>((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (codigo) => resolve(codigo));
  });

  try {
    await responder(RESPUESTAS.llave, API_KEY);
    const statusEspera = (async () => {
      const inicio = Date.now();
      while (!stdout.includes("HTTP ") && child.exitCode === null && Date.now() - inicio < 5_000) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    })();
    await statusEspera;
    if (stdout.includes("HTTP 401")) {
      child.stdin.end();
    } else {
      await responder(RESPUESTAS.cuenta, "");
      if (args.includes("--dry-run")) {
        await responder(RESPUESTAS.correos, "dueno@sentinel.invalid");
        await responder(RESPUESTAS.issuer, "https://ejemplo.clerk.accounts.dev");
        await responder(RESPUESTAS.publicUrl, "");
      } else {
        await responder(RESPUESTAS.correos, "dueno@sentinel.invalid");
        await responder(RESPUESTAS.issuer, "https://ejemplo.clerk.accounts.dev");
        await responder(RESPUESTAS.publicUrl, "");
        await responder(RESPUESTAS.confirmar, "si");
      }
      child.stdin.end();
    }
    const codigo = await esperarCierre;
    return { codigo, stdout, stderr };
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
}

async function conEntornoDePrueba(estado: number, ejecutar: (contexto: { directorio: string; bin: string; registro: string; origin: string }) => Promise<void>) {
  const directorio = await mkdtemp(path.join(tmpdir(), "pv-configurar-proceso-"));
  const pey = await levantarPey(estado);
  try {
    const shim = await prepararShim(directorio);
    await ejecutar({ directorio, ...shim, origin: pey.origin });
  } finally {
    await new Promise<void>((resolve) => pey.server.close(() => resolve()));
    await rm(directorio, { recursive: true, force: true });
  }
}

describe("configurar CLI process wiring", () => {
  it("uses Convex env set with values on stdin and keeps the key out of output and argv", async () => {
    await conEntornoDePrueba(200, async ({ directorio, bin, origin, registro }) => {
      const resultado = await ejecutarProceso({ bin, directorio, origin });

      expect(resultado.codigo, `${resultado.stdout}\n${resultado.stderr}`).toBe(0);
      expect(resultado.stdout).toContain("Deployment Production destino: fake-capybara-123");
      expect(resultado.stdout).toContain("PAYVRO_MODE: configurada");
      expect(`${resultado.stdout}\n${resultado.stderr}`).not.toContain(API_KEY);
      const llamadas = (await readFile(registro, "utf8")).trim().split("\n").map((linea) => JSON.parse(linea));
      expect(llamadas[0].args).toEqual(["convex", "env", "get", "--prod", expect.stringMatching(/^_PAYVRO_CONFIGURAR_/) ]);
      const escrituras = llamadas.slice(1);
      expect(escrituras.map(({ args }) => args)).toEqual([
        ["convex", "env", "set", "--prod", "PEY_API_KEY"],
        ["convex", "env", "set", "--prod", "PAYVRO_OWNER_EMAILS"],
        ["convex", "env", "set", "--prod", "CLERK_JWT_ISSUER_DOMAIN"],
        ["convex", "env", "set", "--prod", "PAYVRO_MODE"],
      ]);
      expect(escrituras.map(({ stdin }) => stdin)).toEqual([
        API_KEY,
        "dueno@sentinel.invalid",
        "https://ejemplo.clerk.accounts.dev",
        "live",
      ]);
      expect(escrituras.every(({ args }) => !args.includes(API_KEY))).toBe(true);
    });
  }, 15_000);

  it("runs visible prompts in dry-run without invoking npx", async () => {
    await conEntornoDePrueba(200, async ({ directorio, bin, origin }) => {
      const resultado = await ejecutarProceso({ args: ["--dry-run"], bin, directorio, origin });

      expect(resultado.codigo, `${resultado.stdout}\n${resultado.stderr}`).toBe(0);
      expect(resultado.stdout).toContain("Dry run: no se escribió nada en Convex.");
      expect(`${resultado.stdout}\n${resultado.stderr}`).not.toContain(API_KEY);
      await expect(readFile(path.join(directorio, "npx.jsonl"), "utf8")).rejects.toMatchObject({ code: "ENOENT" });
    });
  }, 15_000);

  it("stops before Convex writes when pey returns a non-200 HTTP status", async () => {
    await conEntornoDePrueba(401, async ({ directorio, bin, origin }) => {
      const resultado = await ejecutarProceso({ bin, directorio, origin });

      expect(resultado.codigo).not.toBe(0);
      expect(resultado.stdout).toContain("HTTP 401");
      expect(`${resultado.stdout}\n${resultado.stderr}`).not.toContain(API_KEY);
      await expect(readFile(path.join(directorio, "npx.jsonl"), "utf8")).rejects.toMatchObject({ code: "ENOENT" });
    });
  }, 15_000);
});
