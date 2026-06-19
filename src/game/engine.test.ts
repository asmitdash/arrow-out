import { describe, expect, it } from "vitest";
import { canonicalKey, isWon, legalTaps, tap } from "./engine";
import { findSolution, analyze } from "./solver";
import { BoardState } from "./types";

const make = (w: number, h: number, arrows: { x: number; y: number; dir: "N" | "E" | "S" | "W" }[]): BoardState => ({
  w,
  h,
  arrows: arrows.map((a, i) => ({ ...a, id: i + 1 })),
});

describe("engine.tap", () => {
  it("removes arrow when path is clear", () => {
    const s = make(3, 3, [{ x: 0, y: 0, dir: "E" }]);
    const r = tap(s, 1);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.next.arrows.length).toBe(0);
      expect(isWon(r.next)).toBe(true);
    }
  });

  it("blocks when another arrow is on outgoing line", () => {
    const s = make(3, 3, [
      { x: 0, y: 0, dir: "E" },
      { x: 2, y: 0, dir: "N" },
    ]);
    const r = tap(s, 1);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("blocked");
  });

  it("does not block when blocker is in different row/column", () => {
    const s = make(3, 3, [
      { x: 0, y: 0, dir: "E" },
      { x: 2, y: 1, dir: "N" },
    ]);
    const r = tap(s, 1);
    expect(r.ok).toBe(true);
  });

  it("does not block when blocker is BEHIND the arrow", () => {
    const s = make(3, 3, [
      { x: 1, y: 0, dir: "E" },
      { x: 0, y: 0, dir: "S" },
    ]);
    const r = tap(s, 1);
    expect(r.ok).toBe(true);
  });

  it("returns no-arrow for invalid id", () => {
    const s = make(3, 3, [{ x: 0, y: 0, dir: "E" }]);
    const r = tap(s, 99);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("no-arrow");
  });
});

describe("engine.legalTaps + isWon", () => {
  it("empty board is won", () => {
    expect(isWon(make(3, 3, []))).toBe(true);
  });

  it("legalTaps returns ids of unblocked arrows", () => {
    const s = make(3, 3, [
      { x: 0, y: 0, dir: "E" },
      { x: 2, y: 0, dir: "N" },
    ]);
    const taps = legalTaps(s);
    expect(taps.sort()).toEqual([2]);
  });
});

describe("solver.findSolution", () => {
  it("solves a trivial 1-arrow board", () => {
    const s = make(3, 3, [{ x: 1, y: 1, dir: "N" }]);
    const sol = findSolution(s);
    expect(sol).toEqual([1]);
  });

  it("solves a 3-arrow forced-order puzzle", () => {
    // 1 must leave first (E), then 2 (N), then 3 (W)
    const s = make(3, 3, [
      { x: 0, y: 0, dir: "E" },
      { x: 0, y: 2, dir: "N" },
      { x: 2, y: 2, dir: "W" },
    ]);
    const sol = findSolution(s);
    expect(sol).not.toBeNull();
    expect(sol!.length).toBe(3);
  });

  it("returns null on a deadlocked board", () => {
    // two arrows facing each other, both blocked
    const s = make(3, 1, [
      { x: 0, y: 0, dir: "E" },
      { x: 2, y: 0, dir: "W" },
    ]);
    const sol = findSolution(s);
    expect(sol).toBeNull();
  });
});

describe("canonicalKey", () => {
  it("is stable across arrow ordering", () => {
    const a = make(3, 3, [
      { x: 0, y: 0, dir: "E" },
      { x: 2, y: 2, dir: "N" },
    ]);
    const b = make(3, 3, [
      { x: 2, y: 2, dir: "N" },
      { x: 0, y: 0, dir: "E" },
    ]);
    expect(canonicalKey(a)).toBe(canonicalKey(b));
  });
});

describe("solver.analyze", () => {
  it("classifies a solvable board", () => {
    const s = make(3, 3, [{ x: 1, y: 1, dir: "N" }]);
    const stats = analyze(s);
    expect(stats.solvable).toBe(true);
  });

  it("classifies a deadlocked board as unsolvable", () => {
    const s = make(3, 1, [
      { x: 0, y: 0, dir: "E" },
      { x: 2, y: 0, dir: "W" },
    ]);
    const stats = analyze(s);
    expect(stats.solvable).toBe(false);
  });
});
