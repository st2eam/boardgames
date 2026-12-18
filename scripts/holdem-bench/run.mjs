// node scripts/holdem-bench/run.mjs <pool> <players> <groups> <hands> <split> <modes> <workers>
import assert from "node:assert/strict";
import { Worker, workerData, parentPort } from "node:worker_threads";
import { engines, freeze, baseline } from "./engine.mjs";

const [pool = "direct", size = "6", blocks = "4", length = "24", split = "dev",
  choices = "off,actions,full", jobs = "4"] = process.argv.slice(2);
const modes = choices.split(",");
const n = Number(size), groups = Number(blocks), hands = Number(length);
const workers = Math.min(groups, Number(jobs));
const ids = Array.from({ length: n }, (_, i) => "p" + i);
const avg = arr => arr.reduce((s, x) => s + x, 0) / arr.length;
const round = x => +x.toFixed(3);
function estimate(arr) {
  const m = avg(arr);
  const radius = 1.96 * Math.sqrt(avg(arr.map(x => (x - m) ** 2)) / (arr.length - 1));
  return [m, m - radius, m + radius].map(round);
}

// Synthetic stress opponents have access only to their own legal view.
function script(e, v, style, rng) {
  const [a, b] = v.you.hole.map(e.cardIndex);
  const board = v.board.map(e.cardIndex);
  const loose = style === "loose", high = style === "pressure";
  const made = board.length ? e.strength(board, a, b) >>> 20 :
    a % 13 === b % 13 ? 2 : (a % 13 + b % 13 >= 17 ? 1 : 0);
  const strong = made >= 2;
  const bet = strong ? 0.54 : high ? 0.44 : made ? 0.19 : loose ? 0.04 : 0.02;
  const raise = v.legal.find(x => x.type === "raise");
  const max = v.you.stack + v.you.streetBet;
  const call = v.you.toCall;
  const amount = Math.round(v.currentBet + (v.potTotal + call) * (high ? 0.91 : 0.56));
  const base = { playerId: v.you.id, payload: {} };
  if (raise && rng.next() < bet * (v.currentBet > v.bigBlind ? 0.36 : 1)) {
    return { ...base, type: "raise", payload: { toAmount: Math.min(max, Math.max(raise.toAmount, amount)) } };
  }
  const stay = strong ? 0.94 : loose ? 0.8 : high ? 0.46 : made ? 0.42 : 0.09;
  return { ...base, type: !call ? "check" : rng.next() < stay ? "call" : "fold" };
}

async function room(e, group, hero, mode) {
  const observer = e.createHoldemObserver(mode === "old" ? "off" : mode);
  let conflicts = 0;
  const bots = ids.map((id, i) => i === hero && mode !== "old" ?
    e.current(id, { onRecovery(reason) {
      assert.equal(reason, "range-conflict", "unexpected local fallback");
      conflicts++;
    } }) : e.old(id));
  const report = { net: 0, early: 0, late: 0, played: 0, turns: 0, out: 0, participants: 0,
    pressure: [0, 0, 0, 0], opportunities: [0, 0, 0, 0], routine: [], complex: [] };
  const cash = pool === "cash";
  let state;
  for (let h = 0; h < hands; h++) {
    const seed = ["offline-A", split, n, group, h].join("-");
    const ctx = { rng: e.createRng(seed) };
    if (state && cash && (state.players[hero].stack === 0 ||
        state.players.filter(p => p.stack > 0).length < 2)) break;
    const start = state && cash ? state.players[hero].stack : 200;
    state = state && cash ? e.continueHoldemMatch(state, ctx) :
      { ...e.createHoldemState({ playerIds: ids, playerNames: {}, seed,
        startingStack: 200, smallBlind: 1, bigBlind: 2 }, ctx), handNumber: h + 1 };
    assert.equal(state.handNumber, h + 1);
    report.participants += state.players.filter(p => p.hole.length).length;
    const quarter = Math.floor(h * 4 / hands);
    const style = pool === "switch" ? (quarter < 2 ? "tight" : "loose") : pool;
    const actions = ids.map(() => 0);
    for (let seq = 1; state.phase === "playing"; seq++) {
      assert.ok(seq <= 500);
      const index = state.toActIndex;
      const view = e.projectHoldemView(state, ids[index]);
      const test = index === hero;
      const t = performance.now();
      let action;
      if (test || cash || pool === "direct") {
        ({ action } = await bots[index].think(view,
          test && mode !== "old" ? { localContext: observer.snapshot() } : undefined));
      } else {
        action = script(e, view, style, e.createRng([seed, index, actions[index]++].join("/")));
      }
      if (test) {
        const complex = view.board.length || view.currentBet > view.bigBlind;
        const elapsed = performance.now() - t;
        report[complex ? "complex" : "routine"].push(elapsed);
        if (elapsed > (complex ? 300 : 50) && process.env.HOLDEM_TIMING) {
          console.error(JSON.stringify({ seed, pool, hero, mode, street: view.street, seq, elapsed }));
        }
        if (view.board.length && !view.you.toCall && view.legal.some(a => a.type === "raise")) {
          const [a, b] = view.you.hole.map(e.cardIndex);
          if ((e.strength(view.board.map(e.cardIndex), a, b) >>> 20) === 0) {
            report.opportunities[quarter]++;
            report.pressure[quarter] += Number(action.type === "raise");
          }
        }
      }
      const valid = e.validateHoldemAction(state, action);
      assert.equal(valid, true, JSON.stringify({ seed, action, valid }));
      const result = e.applyHoldemAction(state, action);
      if (mode !== "old") observer.record(e.projectHoldemView(state, null), action, result.events, seq, "ai");
      state = result.state;
      assert.equal(state.players.reduce((s, p) => s + p.stack + p.handBet, 0), 200 * n);
      report.turns++;
    }
    const profit = (state.players[hero].stack - start) / 2;
    report.played++;
    report.net += profit;
    report[h < hands / 2 ? "early" : "late"] += profit;
    report.out = Number(!state.players[hero].stack);
  }
  return { ...report, conflicts };
}

if (parentPort) {
  const e = engines(workerData.frozen);
  for (let g = workerData.offset; g < groups; g += workers) {
    for (const mode of modes) {
      const rows = [];
      for (let i = 0; i < n; i++) rows.push(await room(e, g, i, mode));
      parentPort.postMessage({ g, mode, rows });
    }
  }
} else {
  assert.ok(groups > 1 && hands % 2 === 0 && n >= 2 && n <= 9 && workers > 0);
  assert.ok(["direct", "cash", "switch", "tight", "loose", "pressure"].includes(pool));
  assert.ok(modes.every(x => ["old", "off", "actions", "full"].includes(x)));
  const data = Object.fromEntries(modes.map(m => [m, []]));
  const frozen = freeze();
  await Promise.all(Array.from({ length: workers }, (_, offset) => new Promise((ok, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { offset, frozen }, argv: process.argv.slice(2) });
    w.on("message", ({ g, mode, rows }) => { data[mode][g] = rows; });
    w.on("error", fail);
    w.on("exit", code => code ? fail(new Error("worker exit " + code)) : ok());
  })));
  console.log(JSON.stringify({ baseline, pool, n, groups, hands, split, workers,
    units: pool === "cash" ? "BB/room" : "BB/100", interval: "mean, low95, high95" }));
  const series = (mode, key) => data[mode].map(rows =>
    avg(rows.map(r => r[key])) * (pool === "cash" ? 1 : (key === "net" ? 100 : 200) / hands));
  for (const mode of modes) {
    const all = data[mode].flat();
    const sum = fn => all.reduce((s, r) => s + fn(r), 0);
    const played = sum(r => r.played);
    const metrics = {};
    for (const key of ["net", "early", "late"]) {
      const values = series(mode, key);
      metrics[key] = estimate(values);
      for (const other of modes.slice(0, modes.indexOf(mode))) {
        const base = series(other, key);
        metrics[key + "-" + other] = estimate(values.map((v, i) => v - base[i]));
      }
    }
    for (const key of ["routine", "complex"]) {
      const ms = all.flatMap(r => r[key]).sort((a, b) => a - b);
      metrics[key] = { count: ms.length, ms: [0.5, 0.95, 1].map(p => round(ms[Math.ceil(p * ms.length) - 1] ?? 0)),
        over: ms.filter(t => t > (key === "routine" ? 50 : 300)).length };
    }
    console.log(JSON.stringify({ mode, played, conflicts: sum(r => r.conflicts), turns: sum(r => r.turns), ...metrics,
      out: round(avg(all.map(r => r.out))), players: round(sum(r => r.participants) / played),
      highCardBets: [0, 1, 2, 3].map(i => [sum(r => r.pressure[i]), sum(r => r.opportunities[i])]) }));
  }
}
