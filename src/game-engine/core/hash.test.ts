import { describe, expect, it } from "vitest";
import { stableHash } from "./hash";

describe("stable game state hash", () => {
  it("ignores object key order but preserves the order of moves", () => {
    const moves = [{ seat: 1, turn: 1 }, { seat: 2, turn: 2 }];
    expect(stableHash(moves)).toBe(stableHash([{ turn: 1, seat: 1 }, { turn: 2, seat: 2 }]));
    expect(stableHash(moves)).not.toBe(stableHash(moves.toReversed()));
  });
});
