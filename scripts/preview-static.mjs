import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { LAN_CAPABILITY, LAN_ENDPOINT } from "../src/game-engine/network/room-protocol.mjs";

const root = resolve("out");
const port = Number(process.env.PREVIEW_PORT ?? 3000);
const lan = process.argv.includes("--lan");
const contentTypes = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
  ".json": "application/json",
  ".txt": "text/plain",
};

if (!existsSync(root)) {
  throw new Error("The out directory does not exist. Run the production build first.");
}

const server = createServer((request, response) => {
  let requestPath;
  try {
    requestPath = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }

  if (lan && requestPath === LAN_ENDPOINT) {
    response.writeHead(200, {
      "content-type": "text/plain",
      "cache-control": "no-store",
    }).end(LAN_CAPABILITY);
    return;
  }

  if (requestPath === "/boardgames" || requestPath.startsWith("/boardgames/")) {
    requestPath = requestPath.slice("/boardgames".length) || "/";
  }

  const candidate = resolve(root, `.${requestPath}`);
  if (
    requestPath.includes("\\") ||
    requestPath.includes("\0") ||
    (candidate !== root && !candidate.startsWith(root + sep))
  ) {
    response.writeHead(400).end();
    return;
  }
  const filePath = statSync(candidate, { throwIfNoEntry: false })?.isFile()
    ? candidate
    : join(candidate, "index.html");
  if (!statSync(filePath, { throwIfNoEntry: false })?.isFile()) {
    response.writeHead(404).end("Not found");
    return;
  }

  response.setHeader("content-type", contentTypes[extname(filePath).toLowerCase()] ?? "application/octet-stream");
  if (request.method === "HEAD") response.end();
  else createReadStream(filePath).on("error", () => response.destroy()).pipe(response);
});

if (lan) {
  const { attachLanRelay } = await import("./lan-relay.mjs");
  attachLanRelay(server);
}

server.listen(port, lan ? "0.0.0.0" : "127.0.0.1", () => {
  const listeningPort = server.address().port;
  if (!lan) {
    console.log(`Static preview available at http://localhost:${listeningPort}/boardgames/zh/`);
    return;
  }
  const addresses = Object.values(networkInterfaces()).flat().filter(
    (address) => address?.family === "IPv4" && !address.internal,
  );
  for (const { address } of addresses) {
    console.log(`LAN game shelf: http://${address}:${listeningPort}/boardgames/zh/`);
  }
  if (!addresses.length) console.warn("No LAN IPv4 address found. Connect this computer to the local network.");
});
