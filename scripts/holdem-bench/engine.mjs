// Node-only benchmark. Resolve every baseline import in an isolated source tree.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import ts from "typescript";

export const baseline = "0e07dda02cf67388fa49e54051ae7786ecddb025";
const dir = "game-engine/plugins/texas-holdem";
export function freeze() {
  const root = mkdtempSync(resolve(tmpdir(), "holdem-reference-"));
  process.on("exit", () => rmSync(root, { recursive: true, force: true }));
  const archive = execFileSync("git", ["archive", baseline,
    "src/" + dir, "src/game-engine/core", "src/lib/texas-holdem"]);
  execFileSync("tar", ["-xf", "-", "-C", root], { input: archive });
  return resolve(root, "src");
}

export function engines(frozen) {
  const load = createRequire(import.meta.url);
  const src = resolve("src");
  load.extensions[".ts"] = (mod, filename) => {
    const tree = filename.startsWith(frozen + "/") ? frozen : src;
    const source = readFileSync(filename, "utf8").replaceAll("@/", tree + "/");
    mod._compile(ts.transpileModule(source, { compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
    }}).outputText, filename);
  };
  const plugin = resolve(src, dir);
  return {
    old: load(resolve(frozen, dir, "mockSeat")).createAggressiveHoldemSeat,
    current: load(plugin + "/mockSeat").createAggressiveHoldemSeat,
    ...load(plugin + "/localEquity"),
    ...load(plugin + "/observations"),
    ...load(plugin + "/projectView"),
    ...load(plugin + "/rules"),
    ...load(src + "/game-engine/core/rng"),
  };
}
