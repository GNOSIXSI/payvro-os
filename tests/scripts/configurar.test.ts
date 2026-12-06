import { PassThrough } from "node:stream";
import { describe, expect, it, vi } from "vitest";
// @ts-expect-error The JavaScript CLI is exercised directly by Vitest.
import { configurar, leerOculto } from "../../scripts/configurar.mjs";

const API_KEY = ["sk", "live", "SENTINEL_API_KEY_9f3a"].join("_");
const CUENTA_ID = "01ARZ3NDEKTSV4RRFFQ69G5FAV";
const DEPLOYMENT = "brave-capybara-123";

function crearDependencias({
  respuestas = ["", "dueno@sentinel.invalid", "https://ejemplo.clerk.accounts.dev", "", "si"],
  estadoLlave = 200,
  estadoCuenta = "ACTIVE",
} = {}) {
  const stdout: string[] = [];
  const stderr: string[] = [];
  const argumentos: string[][] = [];
  const entradas: Buffer[] = [];
  const pedirTexto = vi.fn(async () => respuestas.shift() ?? "");
  const pedirOculto = vi.fn(async () => API_KEY);
  const fetchPey = vi.fn(async (url: string) => {
    if (url === "https://api.pey.mx/transaction/api-key") return { status: estadoLlave };
    return { status: 200, json: async () => ({ codiStatus: estadoCuenta, clabe: CUENTA_ID, name: "No imprimir" }) };
  });
  const ejecutarConvex = vi.fn((args: string[], input?: Buffer) => {
    argumentos.push([...args]);
    if (input) entradas.push(Buffer.from(input));
    if (args[1] === "get") {
      return {
        status: 0,
        stdout: Buffer.from(`Environment variable not found (on prod deployment ${DEPLOYMENT})`),
        stderr: Buffer.alloc(0),
      };
    }
    return {
      status: 0,
      stdout: Buffer.from(API_KEY),
      stderr: Buffer.from(CUENTA_ID),
    };
  });

  return {
    stdout,
    stderr,
    argumentos,
    entradas,
    pedirTexto,
    pedirOculto,
    fetchPey,
    ejecutarConvex,
    dependencias: {
      argv: [],
      preguntarTexto: pedirTexto,
      preguntarOculto: pedirOculto,
      fetchPey,
      ejecutarConvex,
      mostrar: (texto: string) => stdout.push(texto),
      reportar: (texto: string) => stderr.push(texto),
      aleatorio: () => "0123456789abcdef01234567",
    },
  };
}

describe("configurar", () => {
  it("keeps the pey key out of output and Convex argv, passing each value only through stdin", async () => {
    const deps = crearDependencias();

    const codigo = await configurar(deps.dependencias);

    expect(codigo).toBe(0);
    expect(deps.argumentos.every((args) => !args.join(" ").includes(API_KEY))).toBe(true);
    expect(deps.argumentos.every((args) => !args.join(" ").includes(CUENTA_ID))).toBe(true);
    expect(deps.entradas.map((entrada) => entrada.toString("utf8"))).toEqual([
      API_KEY,
      "dueno@sentinel.invalid",
      "https://ejemplo.clerk.accounts.dev",
      "live",
    ]);
    expect(deps.ejecutarConvex.mock.calls
      .filter(([, entrada]) => entrada)
      .every(([, entrada]) => (entrada as Buffer).every((byte) => byte === 0))).toBe(true);
    expect(deps.argumentos.filter((args) => args[1] === "set").map((args) => args[3])).toEqual([
      "PEY_API_KEY",
      "PAYVRO_OWNER_EMAILS",
      "CLERK_JWT_ISSUER_DOMAIN",
      "PAYVRO_MODE",
    ]);
    const salida = [...deps.stdout, ...deps.stderr].join("\n");
    expect(salida).not.toContain(API_KEY);
    expect(salida).not.toContain(CUENTA_ID);
    expect(salida).not.toContain("No imprimir");
    expect(deps.argumentos.filter((args) => args[1] === "set").every((args) => args[2] === "--prod")).toBe(true);
  });

  it("does not write when pey rejects the API key and exits nonzero", async () => {
    const deps = crearDependencias({ estadoLlave: 401 });

    const codigo = await configurar(deps.dependencias);

    expect(codigo).not.toBe(0);
    expect(deps.stdout.join("\n")).toContain("HTTP 401");
    expect(deps.ejecutarConvex).not.toHaveBeenCalled();
    expect(deps.stdout.join("\n")).not.toContain(API_KEY);
    expect(deps.stderr.join("\n")).not.toContain(API_KEY);
  });

  it("does not write PEY_BANK_ACCOUNT_ID when the optional account id is empty", async () => {
    const deps = crearDependencias();

    const codigo = await configurar(deps.dependencias);

    expect(codigo).toBe(0);
    expect(deps.fetchPey).toHaveBeenCalledTimes(1);
    expect(deps.argumentos.flat().filter((arg) => arg === "PEY_BANK_ACCOUNT_ID")).toHaveLength(0);
  });

  it("does not call Convex in dry-run and prints only variable names", async () => {
    const deps = crearDependencias({ respuestas: [CUENTA_ID, "dueno@sentinel.invalid", "https://ejemplo.clerk.accounts.dev", "https://tienda.example.com"] });

    const codigo = await configurar({ ...deps.dependencias, argv: ["--dry-run"] });

    expect(codigo).toBe(0);
    expect(deps.ejecutarConvex).not.toHaveBeenCalled();
    const salida = [...deps.stdout, ...deps.stderr].join("\n");
    expect(salida).toContain("PEY_API_KEY");
    expect(salida).toContain("PEY_BANK_ACCOUNT_ID");
    expect(salida).toContain("PAYVRO_OWNER_EMAILS");
    expect(salida).toContain("CLERK_JWT_ISSUER_DOMAIN");
    expect(salida).toContain("PAYVRO_PUBLIC_URL");
    expect(salida).toContain("PAYVRO_MODE");
    expect(salida).not.toContain(API_KEY);
    expect(salida).not.toContain(CUENTA_ID);
    expect(salida).not.toContain("No imprimir");
    expect(salida).not.toContain("dueno@sentinel.invalid");
    expect(salida).not.toContain("tienda.example.com");
  });

  it("reads a hidden prompt without echoing typed characters", async () => {
    const input = new PassThrough() as PassThrough & {
      isTTY: boolean;
      setRawMode: (modo: boolean) => void;
    };
    input.isTTY = true;
    input.setRawMode = vi.fn();
    const output: string[] = [];
    const pending = leerOculto("Llave: ", input, { write: (texto: string) => output.push(texto) });

    input.emit("keypress", "s", { name: "s" });
    input.emit("keypress", "e", { name: "e" });
    input.emit("keypress", "c", { name: "c" });
    input.emit("keypress", undefined, { name: "return" });
    const result = await pending;

    expect(result).toBe("sec");
    expect(output.join("")).not.toContain("sec");
    expect(input.setRawMode).toHaveBeenNthCalledWith(1, true);
    expect(input.setRawMode).toHaveBeenLastCalledWith(false);
  });
});
