import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { lobby } from "./server.mjs";

const source = dirname(fileURLToPath(import.meta.url));
const project = resolve(source, "../..");
const prefix = "/boardgames/";
const types = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/x-component; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

export function themeAssets(manifest) {
  assert(manifest && typeof manifest === "object" && !Array.isArray(manifest), "Invalid theme manifest");
  const themes = Object.keys(manifest).sort();
  assert(themes.includes("token"), "Missing default theme");
  for (const id of themes) {
    // IDs become URL segments. The stored preference allows 32 bytes including LF.
    assert(id.length <= 31 && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id), "Invalid theme ID");
  }
  const images = new Set();
  for (const art of Object.values(manifest)) {
    assert(art && typeof art === "object" && !Array.isArray(art));
    for (const file of Object.values(art)) {
      assert(typeof file === "string" && /^[\w-]+\.(webp|png|svg)$/.test(file), "Invalid art filename");
      images.add(prefix + "images/game-engine/texas-holdem/" + file);
    }
  }
  return { themes, images: [...images] };
}

export function collect(out, manifest) {
  const { themes, images } = themeAssets(manifest);
  const bridge = fs.readFileSync(join(source, "adapter.html"), "utf8")
    .replace("__HOLDEM_THEME_IDS__", JSON.stringify(themes));
  const resources = new Map();

  function add(url) {
    if (resources.has(url)) return;
    assert(url.startsWith(prefix) && !url.split("/").includes("..") && !url.includes("\\"));
    const file = join(out, url.slice(prefix.length), url.endsWith("/") ? "index.html" : "");
    assert(file.startsWith(out + sep) && fs.realpathSync(file) === file && fs.lstatSync(file).isFile(), url);
    const ext = extname(file);
    assert(types[ext], url);
    resources.set(url, null); // prevent circular references
    let bytes = fs.readFileSync(file);
    if (ext === ".html") {
      // Set offline mode before the site's scripts run. Leave bundled JS,
      // Next's route payloads and the original export untouched.
      const text = bytes.toString();
      assert(text.includes("<head>") && text.includes("texas-hold-em"));
      for (const [, src] of text.matchAll(/(?:href|src)="(\/boardgames\/(?:_next\/static\/|icons\/|manifest\.json)[^"]*)"/g)) {
        add(src);
      }
      bytes = Buffer.from(text.replace("<head>", () => "<head>" + bridge));
    } else if (ext === ".css") {
      for (const [, ref] of bytes.toString().matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
        if (ref.startsWith("data:")) continue;
        const asset = new URL(ref, "http://127.0.0.1" + url);
        assert.equal(asset.origin, "http://127.0.0.1");
        add(asset.pathname);
      }
    } else if (url === prefix + "manifest.json") {
      const app = JSON.parse(bytes);
      app.name = app.short_name = "Texas Hold’em";
      app.description = "Offline Texas Hold’em";
      for (const icon of app.icons) add(icon.src);
      bytes = Buffer.from(JSON.stringify(app));
    }
    resources.set(url, [url, types[ext], bytes.toString("base64")]);
  }

  for (const locale of ["zh", "en"]) {
    const route = lobby(locale);
    add(route);
    for (const file of fs.readdirSync(join(out, route.slice(prefix.length))).sort()) {
      if (file.startsWith("__next.") && file.endsWith(".txt")) add(route + file);
    }
  }
  for (const image of images) add(image);
  return { themes, files: [...resources.values()] };
}

function pack(output) {
  assert(output, "Usage: node scripts/holdem-offline/pack.mjs <existing output directory outside the project>");
  const base = fs.realpathSync(output);
  assert(base !== project && !base.startsWith(project + sep), "Choose a folder outside the repository");
  const assets = join(project, "src/game-engine/plugins/texas-holdem/ui/themes/assets.json");
  const bundle = collect(join(project, "out"), JSON.parse(fs.readFileSync(assets)));
  const release = fs.mkdtempSync(join(base, "holdem-offline-"));
  const folder = join(release, "Texas-Holdem");
  fs.mkdirSync(folder);
  for (const file of ["README.txt", "server.mjs", "launch.command"]) {
    const name = file === "launch.command" ? "启动游戏.command" : file;
    fs.copyFileSync(join(source, file), join(folder, name), fs.constants.COPYFILE_EXCL);
  }
  fs.chmodSync(join(folder, "启动游戏.command"), 0o755);
  const payload = gzipSync(JSON.stringify(bundle), { level: 9 });
  fs.writeFileSync(join(folder, "table.gz"), payload, { flag: "wx" });
  // zipfile sets the UTF-8 flag for the Chinese launcher name. Fixed times
  // make repeated packaging of an unchanged export byte-for-byte comparable.
  execFileSync("python3", ["-I", "-c", `
import pathlib, zipfile
root = pathlib.Path("Texas-Holdem")
with zipfile.ZipFile("Texas-Holdem.zip", "x") as archive:
    for file in sorted(root.iterdir()):
        assert file.is_file() and not file.is_symlink()
        entry = zipfile.ZipInfo(file.as_posix())
        entry.create_system = 3
        entry.external_attr = (0o100755 if file.suffix == ".command" else 0o100644) << 16
        archive.writestr(entry, file.read_bytes())
with zipfile.ZipFile("Texas-Holdem.zip") as archive:
    assert archive.testzip() is None
    assert archive.getinfo("Texas-Holdem/启动游戏.command").external_attr >> 16 & 0o111
`], { cwd: release });
  console.log(release);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) pack(process.argv[2]);
