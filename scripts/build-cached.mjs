import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(import.meta.dirname, "..");
const outputDir = join(root, "out");
const cacheFile = join(root, ".next", "cache", "static-export.json");
const buildArgs = process.argv.slice(2);

function hash(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function fileStamp(path) {
  const stats = lstatSync(join(root, path), { bigint: true, throwIfNoEntry: false });
  if (!stats) return [path, "missing"];
  if (stats.isSymbolicLink()) throw new Error(`Cannot fingerprint symlink: ${path}`);
  return [path, `${stats.mode}:${stats.ino}:${stats.size}:${stats.mtimeNs}:${stats.ctimeNs}`];
}

function isGenerated(path) {
  return path.startsWith("public/data/") || path.startsWith("public/images/game-thumbnails/")
    || path === "public/robots.txt" || path === "public/sitemap.xml";
}

function snapshotInputs() {
  const workingFiles = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).split("\0").filter(Boolean);
  // Public assets and content can be consumed by Next even if Git ignores them.
  const buildFiles = ["src", "bbge", "content", "messages", "public", "scripts"].flatMap((dir) =>
    readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
      .filter((entry) => !entry.isDirectory() && !entry.name.endsWith(".tsbuildinfo"))
      .map((entry) => relative(root, join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
  );
  const envFiles = [".env", ".env.local", ".env.production", ".env.production.local"];
  const files = [...new Set([...workingFiles, ...buildFiles, ...envFiles])].sort();
  // npm ci/install updates the installed lockfile. Local dependency edits require a full build.
  const installed = fileStamp("node_modules/.package-lock.json");
  if (installed[1] === "missing") return null;

  const source = files.filter((path) => !isGenerated(path)).map(fileStamp);
  const generated = files.filter(isGenerated).map(fileStamp);
  const environment = Object.entries(process.env).sort(([a], [b]) => a.localeCompare(b));
  const sourceKey = hash([root, process.version, process.platform, process.arch, installed, environment, source]);
  return { sourceKey, key: hash([sourceKey, generated]) };
}

function snapshotOutput() {
  const paths = readdirSync(outputDir, { recursive: true }).sort();
  if (!paths.includes("index.html")) return null;
  const output = paths.map((path) => fileStamp(join("out", path)));
  return hash([fileStamp("out"), fileStamp(".next/BUILD_ID"), output]);
}

function runFullBuild() {
  const npmArgs = ["run", "build", ...(buildArgs.length ? ["--", ...buildArgs] : [])];
  const npm = process.env.npm_execpath;
  const result = npm
    ? spawnSync(process.execPath, [npm, ...npmArgs], { cwd: root, stdio: "inherit" })
    : spawnSync("npm", npmArgs, { cwd: root, stdio: "inherit" });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

function main() {
  if (buildArgs.length) return runFullBuild();

  let before;
  try {
    before = snapshotInputs();
    const cached = JSON.parse(readFileSync(cacheFile, "utf8"));
    if (before && before.key === cached.inputs && cached.output && snapshotOutput() === cached.output) {
      console.log("Static export cache hit: reusing out/.");
      return 0;
    }
  } catch {
    // Missing or unreadable cache snapshots are safe to rebuild.
  }

  const status = runFullBuild();
  if (status !== 0 || !before) return status;

  try {
    const after = snapshotInputs();
    const output = snapshotOutput();
    if (after?.sourceKey === before.sourceKey && output) {
      const tempFile = `${cacheFile}.${process.pid}`;
      writeFileSync(tempFile, JSON.stringify({ inputs: after.key, output }));
      renameSync(tempFile, cacheFile);
    }
  } catch {
    // A usable export does not depend on a writable cache.
  }
  return status;
}

process.exitCode = main();
