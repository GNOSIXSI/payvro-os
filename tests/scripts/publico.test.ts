// @vitest-environment node
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = resolve(process.cwd(), "scripts/revisar-publico.mjs");
let dir: string;

function git(...args: string[]) {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  return r.stdout;
}
function commit(mensaje: string) {
  git("add", "-A");
  git("-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "-m", mensaje);
}
function correr() {
  const r = spawnSync("node", [script], { cwd: dir, encoding: "utf8" });
  return { exit: r.status, salida: r.stdout + r.stderr };
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "payvro-publico-"));
  git("init", "-q", "-b", "main");
  mkdirSync(join(dir, "docs"));
  writeFileSync(join(dir, "docs/limpio.md"), "Texto normal.\n");
  commit("base");
  git("update-ref", "refs/remotes/origin/main", "HEAD");
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("revisar-publico", () => {
  it("pasa con un repositorio limpio", () => {
    expect(correr().exit).toBe(0);
  });

  it.each([
    ["ruta de Linux", "ver /home/agent-runner/repo/x"],
    ["ruta de Windows", String.raw`C:\Users\alguien\WIZ`],
    ["ruta de Windows con barras", "C:/Users/alguien/WIZ"],
    ["carpeta de encargos", "leer ~/encargos/STATE.md"],
    ["enlace de sesión", "https://claude.ai/code/session_abc"],
    ["trailer", "Claude-Session: abc"],
  ])("falla con %s en un archivo", (_n, linea) => {
    writeFileSync(join(dir, "docs/malo.md"), `${linea}\n`);
    commit("agrega malo");
    const r = correr();
    expect(r.exit).toBe(1);
    expect(r.salida).toContain("docs/malo.md:1");
  });

  it("falla con un trailer de sesión en un commit nuevo", () => {
    writeFileSync(join(dir, "docs/otro.md"), "otro\n");
    commit("docs: otro\n\nClaude-Session: abc123");
    const r = correr();
    expect(r.exit).toBe(1);
    expect(r.salida).toContain("commit ");
    expect(r.salida).toContain("trailer de sesión");
  });

  it("falla con Co-Authored-By en un commit nuevo", () => {
    writeFileSync(join(dir, "docs/otro.md"), "otro\n");
    commit("docs: otro\n\nCo-Authored-By: Alguien <a@example.invalid>");
    const r = correr();
    expect(r.exit).toBe(1);
    expect(r.salida).toContain("Co-Authored-By");
  });

  it("falla con una ruta de Windows en mayúsculas", () => {
    writeFileSync(join(dir, "docs/malo.md"), String.raw`D:\USERS\alguien\x` + "\n");
    commit("agrega malo");
    expect(correr().exit).toBe(1);
  });

  it("en CI falla cerrado si no existe origin/main", () => {
    git("update-ref", "-d", "refs/remotes/origin/main");
    const r = spawnSync("node", [script], { cwd: dir, encoding: "utf8", env: { ...process.env, CI: "true" } });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("origin/main");
  });

  it("fuera de CI avisa y sigue si no existe origin/main", () => {
    git("update-ref", "-d", "refs/remotes/origin/main");
    const env = { ...process.env };
    delete env.CI;
    const r = spawnSync("node", [script], { cwd: dir, encoding: "utf8", env });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("aviso");
  });

  it("no culpa a un commit que ya estaba en origin/main", () => {
    writeFileSync(join(dir, "docs/otro.md"), "otro\n");
    commit("docs: otro\n\nClaude-Session: abc123");
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    expect(correr().exit).toBe(0);
  });
});
