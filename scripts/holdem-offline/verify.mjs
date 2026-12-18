import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { chromium, expect } from "@playwright/test";
import { themeAssets } from "./pack.mjs";
import { lobby } from "./server.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const manifest = join(here, "../../src/game-engine/plugins/texas-holdem/ui/themes/assets.json");
const { themes, images } = themeAssets(JSON.parse(fs.readFileSync(manifest)));

// Exercise exactly what a user gets from the ZIP, never replace an existing
// installation or read/write the developer's own theme preference.
function unpack(release, cwd) {
  execFileSync("python3", ["-I", "-c", `
import pathlib, sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as archive:
    names = ["README.txt", "server.mjs", "table.gz", "启动游戏.command"]
    assert sorted(archive.namelist()) == sorted("Texas-Holdem/" + n for n in names)
    for path in archive.namelist():
        target = pathlib.Path(path)
        target.parent.mkdir(exist_ok=True)
        data = archive.read(path)
        assert data == (pathlib.Path(sys.argv[1]).parent / target).read_bytes()
        target.write_bytes(data)
        target.chmod((archive.getinfo(path).external_attr >> 16) & 0o777)
`, join(release, "Texas-Holdem.zip")], { cwd });
  const folder = join(cwd, "Texas-Holdem");
  for (const name of ["server.mjs", "launch.command"]) {
    const local = join(folder, name === "launch.command" ? "启动游戏.command" : name);
    assert(fs.readFileSync(local).equals(fs.readFileSync(join(here, name))), name);
  }
  return folder;
}

async function withServer(folder, home, run) {
  // Finder may launch zsh with no Node.js on PATH.
  const mac = process.platform === "darwin";
  const child = spawn(mac ? "./启动游戏.command" : process.execPath,
    mac ? ["--no-open"] : ["server.mjs", "--no-open"], {
      cwd: folder, stdio: ["ignore", "pipe", "inherit"],
      env: { HOME: home, PATH: "/usr/bin:/bin", LANG: "en_US.UTF-8" },
    });
  const stopped = once(child, "exit");
  try {
    const origin = await Promise.race([
      once(child.stdout, "data").then(([bytes]) => bytes.toString().match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]),
      stopped.then(() => { throw new Error("Launcher exited before serving the game"); }),
    ]);
    assert(origin);
    await run(origin);
    return origin;
  } finally {
    if (child.pid && child.exitCode === null) child.kill();
    if (child.pid) await stopped;
  }
}

async function verifyFiles(folder, origin) {
  const bundle = JSON.parse(gunzipSync(fs.readFileSync(join(folder, "table.gz"))));
  assert.deepEqual(bundle.themes, themes);
  for (const [path, type, encoded] of bundle.files) {
    const response = await fetch(origin + path, { redirect: "error" });
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("content-type"), type, path);
    const body = Buffer.from(await response.arrayBuffer());
    assert(body.length && body.equals(Buffer.from(encoded, "base64")), path);
  }
  for (const path of ["/server.mjs", "/table.gz", "/boardgames/zh/games/avalon/play/"]) {
    assert.equal((await fetch(origin + path)).status, 404, path);
  }
  console.log(`Verified ${bundle.files.length} packaged resources.`);
}

async function play(browser, origin, lang) {
  const zh = lang === "zh";
  const viewport = zh ? { width: 1440, height: 900 } : { width: 412, height: 915 };
  const context = await browser.newContext({ viewport });
  const errors = [];
  const visited = new Set();
  try {
    // The game and preferences use loopback. Block every other origin even
    // if it resolves, and fail the test for any attempt to contact one.
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        errors.push("external request");
        return route.abort();
      }
      visited.add(url.pathname);
      return route.continue();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(`${r.status()} ${new URL(r.url()).pathname}`);
    });
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("websocket", () => errors.push("websocket"));
    page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text().slice(0, 150)); });
    await page.addInitScript(() => {
      // This six-seat deal puts the human first. Leave IDs untouched.
      const random = crypto.getRandomValues.bind(crypto);
      Object.defineProperty(crypto, "getRandomValues", {
        configurable: true,
        value: (bytes) => bytes instanceof Uint8Array && bytes.length === 8 ? bytes.fill(4) : random(bytes),
      });
    });
    await page.goto(origin + lobby(lang));
    const seats = page.getByTestId("lobby-seat");
    const button = (name) => page.getByRole("button", { name, exact: true });
    const table = page.locator("[data-holdem-table]");
    const theme = page.locator("[data-holdem-theme]");
    const saved = () => page.evaluate(() => window.holdemPreferences.read());
    const select = async (id) => {
      await page.getByTestId("holdem-settings").click();
      await page.locator(`[data-holdem-choice="${id}"]`).click();
      await expect(page.getByTestId("theme-" + id)).toBeChecked();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(theme).toHaveAttribute("data-holdem-theme", id);
      await expect(theme).toHaveAttribute("data-art-ready", "true");
      await expect.poll(saved).toBe(id);
    };
    await expect(seats).toHaveCount(1);
    assert(await page.evaluate(() => window.__GAME_ENGINE_OFFLINE__ === true));
    assert.equal(await saved(), zh ? null : "steam");
    await expect(theme).toHaveAttribute("data-holdem-theme", zh ? "token" : "steam");
    if (zh) await select("forest");

    const add = button(zh ? "加 AI" : "Add AI");
    for (let i = 1; i < 6; i++) await add.click();
    await expect(seats).toHaveCount(6);
    await expect(seats.getByRole("radio")).toHaveCount(0);
    await expect(page.getByLabel(zh ? "邀请链接" : "Invite link")).toHaveCount(0);
    await expect(page.getByTestId("play-lobby")).not.toContainText("DeepSeek");
    await button(zh ? "开始游戏" : "Start match").click();
    await expect(table.locator("[data-seat-id]")).toHaveCount(6);
    await expect(table).toHaveAttribute("data-theme", zh ? "forest" : "steam");
    const chosen = zh ? "steam" : "token";
    await select(chosen);
    await expect(table).toHaveAttribute("data-theme", chosen);
    await expect(table.getByTestId("holdem-card-face")).toHaveCount(2);
    await table.getByRole("button", { name: zh ? /^跟注/ : /^Call/ }).click();
    const acting = table.getByTestId("holdem-seat-rail").locator("[data-active]");
    await expect(acting).toHaveCount(1);
    const first = await acting.getAttribute("data-seat-id");
    await expect(acting).not.toHaveAttribute("data-seat-id", first);
    await page.evaluate(async () => { await document.fonts.ready; });
    for (const image of images) assert(visited.has(image), image);
    await table.getByRole("link").first().click();
    await expect(seats).toHaveCount(1);
    await expect(page).toHaveURL(origin + lobby(lang));
    await expect(theme).toHaveAttribute("data-holdem-theme", chosen);
    assert.equal(await saved(), chosen);
    assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
    console.log({ lang, viewport, origin, requests: visited.size, errors });
  }
}

async function verify(release) {
  assert(release, "Usage: node scripts/holdem-offline/verify.mjs <directory printed by pack.mjs>");
  const scratch = fs.mkdtempSync(join(tmpdir(), "holdem-verify-"));
  let browser;
  try {
    const folder = unpack(fs.realpathSync(release), scratch);
    const home = join(scratch, "test-user");
    const bin = join(home, ".nvm/versions/node", process.version, "bin");
    fs.mkdirSync(bin, { recursive: true });
    fs.symlinkSync(process.execPath, join(bin, "node"));
    browser = await chromium.launch({
      headless: true, channel: "chrome",
      args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"],
    });
    const previous = await withServer(folder, home, async (origin) => {
      await verifyFiles(folder, origin);
      await play(browser, origin, "zh");
    });
    await withServer(folder, home, async (origin) => {
      assert.notEqual(origin, previous);
      await play(browser, origin, "en");
    });
    assert.equal(fs.readFileSync(join(home, ".game-shelf-holdem/theme"), "utf8").trim(), "token");
  } finally {
    await browser?.close();
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

await verify(process.argv[2]);
