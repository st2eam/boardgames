import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";

const host = "127.0.0.1";
const preference = "/boardgames/_holdem/theme";
export const lobby = (lang) => `/boardgames/${lang}/games/texas-hold-em/play/`;

// The browser's origin changes with the port. Store only the validated theme
// identifier, never the room, hand, browser profile or application settings.
function themeStorage(home, allowed) {
  const dir = join(home, ".game-shelf-holdem");
  const file = join(dir, "theme");
  function checkTarget() {
    const parent = fs.lstatSync(dir, { throwIfNoEntry: false });
    if (!parent) return false;
    if (!parent.isDirectory() || (process.getuid && parent.uid !== process.getuid())) {
      throw new Error("Invalid preferences directory");
    }
    const entry = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!entry) return false;
    if (!entry.isFile() || entry.nlink !== 1) throw new Error("Invalid preference file");
    return true;
  }
  return {
    read() {
      if (!checkTarget()) return null;
      const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
      try {
        if (fs.fstatSync(fd).size > 32) return null;
        const id = fs.readFileSync(fd, "utf8").trim();
        return allowed.has(id) ? id : null;
      } finally {
        fs.closeSync(fd);
      }
    },
    write(id) {
      if (!allowed.has(id)) return false;
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      checkTarget();
      const tmp = join(dir, randomUUID() + ".tmp");
      fs.writeFileSync(tmp, id + "\n", { mode: 0o600, flag: "wx" });
      try {
        fs.renameSync(tmp, file);
      } finally {
        fs.rmSync(tmp, { force: true });
      }
      return true;
    },
  };
}

function policy(html) {
  // Only allow the static export's known inline scripts and our local adapter.
  const hashes = new Set();
  for (const [, script] of html.toString().matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
    if (script) hashes.add("'sha256-" + createHash("sha256").update(script).digest("base64") + "'");
  }
  return [
    "default-src 'self'", "script-src 'self' " + [...hashes].join(" "),
    "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
    "connect-src 'self'", "frame-ancestors 'none'", "form-action 'self'",
    "object-src 'none'", "base-uri 'none'", "worker-src 'none'",
  ].join("; ");
}

export function tableServer({ files, themes }, home = homedir()) {
  const storage = themeStorage(home, new Set(themes));
  // Requests are lookups in a closed in-memory map, never filesystem paths.
  const resources = new Map(files.map(([url, type, encoded]) => {
    const bytes = Buffer.from(encoded, "base64");
    const headers = { "Content-Type": type, "Content-Length": bytes.length };
    if (type.startsWith("text/html")) headers["Content-Security-Policy"] = policy(bytes);
    return [url, { headers, bytes }];
  }));
  return createServer((req, res) => {
    const { headers, method, url } = req;
    const authority = `${host}:${req.socket.localPort}`;
    const end = (status) => res.writeHead(status).end();
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("Referrer-Policy", "same-origin");
    if (headers.host !== authority) return end(403);
    if (!url.startsWith("/") || /[%\\]|(?:^|\/)\.\.(?:\/|$)/.test(url.split("?")[0])) return end(400);
    if (url === preference || url.startsWith(preference + "/")) {
      // GET may omit Origin. Require a non-simple header on both requests,
      // disallow cross-site fetches, and check the exact origin on writes.
      const expected = "http://" + authority;
      if (headers["x-holdem-preferences"] !== "1" ||
          (headers["sec-fetch-site"] && headers["sec-fetch-site"] !== "same-origin") ||
          ((headers.origin !== undefined || method === "PUT") && headers.origin !== expected)) {
        return end(403);
      }
      try {
        if (method === "GET" && url === preference) {
          const selection = storage.read();
          return res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(selection));
        }
        if (method === "PUT" && url.startsWith(preference + "/")) {
          if (headers["transfer-encoding"] || Number(headers["content-length"] ?? 0)) return end(400);
          return end(storage.write(url.slice(preference.length + 1)) ? 204 : 400);
        }
        return end(405);
      } catch {
        return end(503);
      }
    }
    if (method !== "GET" && method !== "HEAD") return end(405);
    const [path] = url.split("?");
    if (["/", "/boardgames/", "/boardgames"].includes(path) ||
        /^\/boardgames\/(en|zh)\/(?:games\/texas-hold-em\/?)?$/.test(path) ||
        (path.endsWith("/play/") && url.includes("?"))) {
      const lang = path.startsWith("/boardgames/en/") ? "en" : "zh";
      return res.writeHead(302, { Location: lobby(lang) }).end();
    }
    const asset = resources.get(path);
    if (!asset) return end(404);
    res.writeHead(200, asset.headers).end(method === "HEAD" ? undefined : asset.bytes);
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const file = new URL("./table.gz", import.meta.url);
  if (!fs.lstatSync(file).isFile()) throw new Error("Missing offline data");
  const server = tableServer(JSON.parse(gunzipSync(fs.readFileSync(file))));
  server.listen(0, host, () => {
    const base = `http://${host}:${server.address().port}`;
    console.log(`中文 ${base}${lobby("zh")}\nEnglish ${base}${lobby("en")}`);
    console.log("停止游戏请按 Ctrl+C · Press Ctrl+C to stop.");
    if (process.platform === "darwin" && !process.argv.includes("--no-open")) {
      const lang = process.argv.includes("--en") ? "en" : "zh";
      execFile("/usr/bin/open", [base + lobby(lang)], (error) => {
        if (error) console.log("请在浏览器中打开上面的网址。");
      });
    }
  });
}
