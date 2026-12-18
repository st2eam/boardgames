import { combinations, yieldForInput, type Combo } from "./localEquity";

// Heads-up river subgame: check to showdown or bet B, then call or fold.
// Check-raises, more sizes and future streets are outside this abstraction.
// Alternating regret matching+ with linear averaging (Tammelin, arXiv:1407.5042).
class Strategy {
  readonly play: Float64Array;
  private aggressive: Float64Array;
  private passive: Float64Array;

  constructor(size: number) {
    this.play = new Float64Array(size).fill(0.5);
    this.aggressive = new Float64Array(size);
    this.passive = new Float64Array(size);
  }

  update(i: number, advantage: number) {
    const p = this.play[i];
    const a = Math.max(0, this.aggressive[i] + (1 - p) * advantage);
    const b = Math.max(0, this.passive[i] - p * advantage);
    this.aggressive[i] = a;
    this.passive[i] = b;
    this.play[i] = a + b > 0 ? a / (a + b) : 0.5;
  }
}

// Compute the legal opponent mass and the share beaten by each hand in
// linear time. Two half-passes through equal scores account for ties. Card
// removal subtracts both blockers and adds the doubly-subtracted hand back.
class Reach {
  readonly total: Float64Array;
  readonly won: Float64Array;
  private weights: Float64Array;
  private cards = new Float64Array(52);
  private prefix = new Float64Array(52);
  private ends: number[] = [];

  constructor(private hands: Combo[]) {
    const n = hands.length;
    this.total = new Float64Array(n);
    this.won = new Float64Array(n);
    this.weights = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      if (hands[i].score !== hands[i + 1]?.score) this.ends.push(i + 1);
    }
  }

  calculate(prior: number[], play?: Float64Array) {
    this.cards.fill(0);
    this.prefix.fill(0);
    let mass = 0;
    for (let i = 0; i < this.hands.length; i++) {
      const { a, b } = this.hands[i];
      const w = prior[i] * (play ? play[i] : 1);
      this.weights[i] = w;
      mass += w;
      this.cards[a] += w;
      this.cards[b] += w;
    }
    let sum = 0, start = 0;
    for (const end of this.ends) {
      for (let half = 0; half < 2; half++) {
        for (let i = start; i < end; i++) {
          const { a, b } = this.hands[i];
          const w = this.weights[i] / 2;
          sum += w;
          this.prefix[a] += w;
          this.prefix[b] += w;
        }
        if (half) continue;
        for (let i = start; i < end; i++) {
          const { a, b } = this.hands[i];
          const w = this.weights[i];
          this.total[i] = mass - this.cards[a] - this.cards[b] + w;
          this.won[i] = sum - this.prefix[a] - this.prefix[b] + w / 2;
        }
      }
      start = end;
    }
  }
}

export async function solveRiverRanges(
  board: number[], pot: number, bet: number,
  bettorPower: number | number[], callerPower: number | number[],
) {
  let deadline = performance.now() + 8;
  const hands = combinations(board); // all 1,081 pairs, including our actual cards
  const bettors = Array.isArray(bettorPower) ? bettorPower : hands.map((c) => c.prior ** bettorPower);
  const callers = Array.isArray(callerPower) ? callerPower : hands.map((c) => c.prior ** callerPower);
  const betPolicy = new Strategy(hands.length);
  const callPolicy = new Strategy(hands.length);
  const check = new Reach(hands);
  const active = new Reach(hands);
  check.calculate(callers);
  const betFrequency = new Float64Array(hands.length);
  const callFrequency = new Float64Array(hands.length);
  let weights = 0;
  for (let iteration = 1; iteration <= 64; iteration++) {
    active.calculate(callers, callPolicy.play);
    for (let i = 0; i < hands.length; i++) {
      const foldMass = check.total[i] - active.total[i];
      const called = (pot + 2 * bet) * active.won[i] - bet * active.total[i];
      betPolicy.update(i, pot * foldMass + called - pot * check.won[i]);
    }
    active.calculate(bettors, betPolicy.play);
    for (let i = 0; i < hands.length; i++) {
      callPolicy.update(i, (pot + 2 * bet) * active.won[i] - bet * active.total[i]);
    }
    for (let i = 0; i < hands.length; i++) {
      betFrequency[i] += iteration * betPolicy.play[i];
      callFrequency[i] += iteration * callPolicy.play[i];
    }
    weights += iteration;
    if (performance.now() >= deadline) {
      await yieldForInput();
      deadline = performance.now() + 8;
    }
  }
  for (let i = 0; i < hands.length; i++) {
    betFrequency[i] /= weights;
    callFrequency[i] /= weights;
  }
  return { hands, betFrequency, callFrequency, check };
}

// Read the hero's actual hand only after solving the public river game.
export async function solveRiver(
  board: number[], hero: number[], pot: number, bet: number,
  bettorPower: number | number[], callerPower: number | number[],
) {
  const { hands, betFrequency, callFrequency, check } =
    await solveRiverRanges(board, pot, bet, bettorPower, callerPower);
  const index = hands.findIndex(({ a, b }) => hero.includes(a) && hero.includes(b));
  return {
    bet: betFrequency[index],
    call: callFrequency[index],
    equity: check.won[index] / check.total[index],
  };
}
