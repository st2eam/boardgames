// With the production static preview running, measure real seat transitions
// separately from the simulator's pure think() duration.
import assert from "node:assert/strict";
import { chromium, devices } from "playwright";

const base = process.env.HOLDEM_PREVIEW ?? "http://127.0.0.1:3000/boardgames";
const browser = await chromium.launch({ args: ["--enable-precise-memory-info"] });
try {
  for (const mobile of [false, true]) {
    for (const n of [6, 9]) {
      const context = await browser.newContext(mobile ?
        devices["Pixel 7"] : { viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", err => errors.push(err.message));
      await page.addInitScript(byte => {
        const random = crypto.getRandomValues.bind(crypto);
        Object.defineProperty(crypto, "getRandomValues", {
          configurable: true, value: b => b instanceof Uint8Array && b.length === 8 ? b.fill(byte) : random(b),
        });
      }, n === 6 ? 20 : 1);
      await page.goto(base + "/zh/games/texas-hold-em/play/");
      const button = name => page.getByRole("button", { name, exact: true });
      for (let i = 1; i < n; i++) await button("加 AI").click();
      await context.setOffline(true);
      await page.evaluate(() => {
        const trace = window.holdemTrace = { turns: [], frames: [], heap: 0, long: [] };
        let previous;
        new PerformanceObserver(list => {
          if (trace.turns.length) trace.long.push(...list.getEntries().map(e => Math.round(e.duration)));
        }).observe({ type: "longtask" });
        new MutationObserver(() => {
          const active = document.querySelector("[data-seat-id][data-active]");
          if (!active) return;
          const id = active.classList.contains("holdem-hero") ? "hero" : active.dataset.seatId;
          if (trace.turns.at(-1)?.id !== id) trace.turns.push({ id, t: performance.now() });
        }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-active"] });
        function frame(t) {
          if (trace.turns.at(-1)?.id === "hero") return;
          if (trace.turns.length) {
            if (previous) trace.frames.push(t - previous);
            previous = t;
            trace.heap = Math.max(trace.heap, performance.memory.usedJSHeapSize);
          }
          requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      });
      await button("开始游戏").click();
      await page.locator(".holdem-hero[data-active]").waitFor({ state: "attached", timeout: 20000 });
      const { turns, frames, heap, long } = await page.evaluate(() => window.holdemTrace);
      const delays = turns.slice(1).map(({ t }, i) => Math.round(t - turns[i].t));
      const percentiles = a => {
        const sorted = [...a].sort((x, y) => x - y);
        return [0.5, 0.95, 1].map(p => Math.round(sorted[Math.ceil(sorted.length * p) - 1]));
      };
      console.log(JSON.stringify({ mobile, n, delays, wait: percentiles(delays), frame: percentiles(frames),
        frames: frames.length, over50: frames.filter(ms => ms > 50).length,
        long, peakHeapMiB: +(heap / (1024 * 1024)).toFixed(2), errors }));
      assert.equal(delays.length, n - 1);
      assert.deepEqual(errors, []);
      await context.close();
    }
  }
} finally {
  await browser.close();
}
