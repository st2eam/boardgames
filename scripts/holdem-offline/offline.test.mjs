import assert from "node:assert/strict";
import { once } from "node:events";
import fs from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { collect, themeAssets } from "./pack.mjs";
import { lobby, tableServer } from "./server.mjs";

const theme = "/boardgames/_holdem/theme";
const manifest = { token: {}, forest: { scene: "scene.webp" }, steam: { back: "back.svg" } };
const { themes, images } = themeAssets(manifest);

// All tests use synthetic assets and private temporary homes.
function temporary(t) {
  const root = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), "holdem-test-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

function fixture(t) {
  const root = temporary(t);
  const put = (url, body) => {
    const file = join(root, url.slice("/boardgames/".length));
    fs.mkdirSync(join(file, ".."), { recursive: true });
    fs.writeFileSync(file, body);
    return file;
  };
  const html = '<html><head><script src="/boardgames/_next/static/scripts.js"></script></head><body>texas-hold-em</body></html>';
  put(lobby("zh") + "index.html", html);
  put(lobby("en") + "index.html", html);
  put(lobby("en") + "__next._tree.txt", "tree");
  put("/boardgames/_next/static/scripts.js", "console.log(1)");
  put("/boardgames/unused.webp", "unrelated");
  const artFiles = images.map((file) => put(file, "picture"));
  return { root, artFiles, html, put };
}

async function run(t, home, bundle = { themes, files: [] }) {
  const server = tableServer(bundle, home).listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  t.after(() => server.close());
  const send = (path, method = "GET", overrides = {}) => new Promise((resolve, reject) => {
    const headers = { "X-Holdem-Preferences": "1", Origin: origin, ...overrides };
    request(origin, { method, path, headers }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => { body += chunk; });
      res.on("end", () => resolve({ status: res.statusCode, body, headers: res.headers }));
    }).on("error", reject).end();
  });
  return { send, origin };
}

test("the adapter is local to the package, and only the listed assets are included", async (t) => {
  const { root, html } = fixture(t);
  const bundle = collect(root, manifest);
  assert.equal(bundle.files.length, 6);
  assert.equal(fs.readFileSync(join(root, "zh/games/texas-hold-em/play/index.html"), "utf8"), html);
  const { send } = await run(t, temporary(t), bundle);
  const home = await send(lobby("zh"));
  assert.match(home.body, /<head><script>[^<]*window\.__GAME_ENGINE_OFFLINE__ = true/);
  assert.match(home.body, /window\.holdemPreferences/);
  assert(!home.body.includes("__HOLDEM_THEME_IDS__"));
  assert.match(home.headers["content-security-policy"], /connect-src 'self'/);
  assert.match(home.headers["content-security-policy"], /sha256-/);
  assert.equal((await send("/boardgames/_next/static/scripts.js")).body, "console.log(1)");
  assert.equal((await send(images[1])).headers["content-type"], "image/svg+xml");
  assert.equal((await send("/boardgames/unused.webp")).status, 404);
  assert.equal((await send("/server.mjs")).status, 404);
  assert.equal((await send("/boardgames/en/games/texas-hold-em/")).headers.location, lobby("en"));
  assert.equal((await send(lobby("zh") + "?room=unused")).headers.location, lobby("zh"));
});

test("the bridge serializes writes after failures and keeps navigation inside local play", async (t) => {
  const { root } = fixture(t);
  const { send, origin } = await run(t, temporary(t), collect(root, manifest));
  const page = (await send(lobby("zh"))).body;
  const listeners = {};
  const destinations = [];
  const window = {};
  let fail = true;
  runInNewContext(page.match(/<script>([\s\S]*?)<\/script>/)[1], {
    URL, window,
    document: { addEventListener(name, listener) { listeners[name] = listener; } },
    location: { origin, pathname: lobby("zh"), assign: (path) => destinations.push(path) },
    fetch: async (path, options) => {
      assert.equal(options.mode, "same-origin");
      if (fail) {
        fail = false;
        return { ok: false };
      }
      const res = await send(path, options.method, options.headers);
      return { ok: res.status < 300, json: () => JSON.parse(res.body) };
    },
  });
  assert.equal(window.__GAME_ENGINE_OFFLINE__, true);
  const store = window.holdemPreferences;
  await assert.rejects(store.write("unknown"), /Unknown table theme/);
  const failed = assert.rejects(store.write("token"), /Cannot save/);
  await Promise.all([failed, store.write("forest"), store.write("steam")]);
  assert.equal(await store.read(), "steam");
  const click = (href, type = "click") => listeners[type]({
    type, target: { closest: () => ({ href }) }, preventDefault() {}, stopImmediatePropagation() {},
  });
  click("https://example.org/");
  click(origin + lobby("zh") + "#anchor");
  click(origin + lobby("en"), "auxclick");
  click(origin + "/boardgames/en/games/texas-hold-em/");
  click(origin + lobby("zh") + "?room=other");
  assert.deepEqual(destinations, [lobby("en"), lobby("zh")]);
});

test("local CSS dependencies are included and external imports via url() fail closed", (t) => {
  const { root, html } = fixture(t);
  const dir = join(root, "_next/static");
  fs.writeFileSync(join(root, "zh/games/texas-hold-em/play/index.html"),
    html.replace("</head>", '<link href="/boardgames/_next/static/game.css"/></head>'));
  fs.writeFileSync(join(dir, "game.css"), "src:url('./game.woff2');background:url(data:image/png;base64,YQ==)");
  fs.writeFileSync(join(dir, "game.woff2"), "font");
  assert(collect(root, manifest).files.some(([path, type]) => path.endsWith("game.woff2") && type === "font/woff2"));
  fs.writeFileSync(join(dir, "game.css"), "src:url('https://example.org/game.woff2')");
  assert.throws(() => collect(root, manifest));
});

test("a fourth registered theme reaches both bridges and all preload assets ship once", async (t) => {
  const { root, put } = fixture(t);
  const extended = { ...manifest, "night-4": { scene: "night.webp", portraits: "stars.png", back: "back.svg" } };
  const prefix = "/boardgames/images/game-engine/texas-holdem/";
  put(prefix + "night.webp", "evening");
  put(prefix + "stars.png", "constellations");
  // The game preloads every art role in every registered theme.
  const preload = Object.values(extended).flatMap((art) => Object.values(art).map((file) => prefix + file));
  const expected = [...new Set(preload)].sort();
  assert.deepEqual(themeAssets(extended).images.sort(), expected);
  const bundle = collect(root, extended);
  assert.deepEqual(bundle.themes, Object.keys(extended).sort());
  assert.deepEqual(bundle.files.map(([path]) => path).filter((path) => path.startsWith(prefix)).sort(), expected);
  const { send } = await run(t, temporary(t), bundle);
  for (const lang of ["zh", "en"]) {
    const page = (await send(lobby(lang))).body;
    assert(page.includes(JSON.stringify(bundle.themes)));
  }
  for (const path of expected) assert.equal((await send(path)).status, 200);
  assert.equal((await send(theme + "/night-4", "PUT")).status, 204);
  assert.equal((await send(theme + "/night-5", "PUT")).status, 400);
  assert.equal(JSON.parse((await send(theme)).body), "night-4");
});

test("invalid manifests, missing images and linked assets fail the build", (t) => {
  assert.throws(() => themeAssets({ forest: {} }), /Missing default theme/);
  for (const id of ["", "-steam", "a/b", "../", "Theme", "abc?x=1", "__proto__", "a".repeat(32)]) {
    assert.throws(() => themeAssets({ ...manifest, [id]: {} }), /Invalid theme ID/);
  }
  assert.throws(() => themeAssets({ ...manifest, token: { x: "../other.webp" } }));
  const { root, artFiles } = fixture(t);
  fs.unlinkSync(artFiles[1]);
  assert.throws(() => collect(root, manifest));
  fs.symlinkSync(artFiles[0], artFiles[1]);
  assert.throws(() => collect(root, manifest));
});

test("preferences persist across ports, never across users", async (t) => {
  const home = temporary(t);
  const first = await run(t, home);
  assert.equal((await first.send(theme)).body, "null");
  for (const id of themes) {
    assert.equal((await first.send(theme + "/" + id, "PUT")).status, 204);
    assert.equal(JSON.parse((await first.send(theme)).body), id);
  }
  const second = await run(t, home);
  assert.notEqual(first.origin, second.origin);
  assert.equal((await second.send(theme)).body, JSON.stringify(themes.at(-1)));
  const other = await run(t, temporary(t));
  assert.equal((await other.send(theme)).body, "null");
  assert.equal(fs.statSync(join(home, ".game-shelf-holdem", "theme")).mode & 0o077, 0);
});

test("only the local application can choose a known theme", async (t) => {
  const home = temporary(t);
  const { send, origin } = await run(t, home);
  for (const headers of [
    { Origin: "null" }, { Origin: origin + ".invalid" }, { Origin: "http://127.0.0.1:1" },
    { "Sec-Fetch-Site": "cross-site" }, { Host: "example.org" }, { "X-Holdem-Preferences": "" },
  ]) {
    assert.equal((await send(theme + "/steam", "PUT", headers)).status, 403);
    assert.equal((await send(theme, "GET", headers)).status, 403);
  }
  for (const id of ["", "other", "token/extra", "__proto__", "../forest", "steam?x=1"]) {
    assert.equal((await send(theme + "/" + id, "PUT")).status, 400);
  }
  assert.equal((await send(theme + "/token", "GET")).status, 405);
  assert.deepEqual(fs.readdirSync(home), []);
});

test("a corrupt preference is ignored, and symlinks cannot redirect reads or writes", async (t) => {
  const home = temporary(t);
  const { send } = await run(t, home);
  const dir = join(home, ".game-shelf-holdem");
  const file = join(dir, "theme");
  fs.mkdirSync(dir);
  fs.writeFileSync(file, "unknown");
  assert.equal((await send(theme)).body, "null");
  const outside = temporary(t);
  fs.writeFileSync(join(outside, "theme"), "forest");
  fs.unlinkSync(file);
  fs.symlinkSync(join(outside, "theme"), file);
  assert.equal((await send(theme)).status, 503);
  assert.equal((await send(theme + "/steam", "PUT")).status, 503);
  fs.unlinkSync(file);
  fs.rmdirSync(dir);
  fs.symlinkSync(outside, dir);
  assert.equal((await send(theme + "/steam", "PUT")).status, 503);
  assert.equal(fs.readFileSync(join(outside, "theme"), "utf8"), "forest");
});
