import { canonicalKey, isWon, legalTaps, tap } from "./engine";
import { BoardState } from "./types";

export interface SolverStats {
  solvable: boolean;
  branchingAvg: number;
  deadEndRatio: number;
  reachableStates: number;
  hasUniqueSolution: boolean;
}

export function analyze(state: BoardState, cap = 200_000): SolverStats {
  const seen = new Set<string>();
  const queue: BoardState[] = [state];
  seen.add(canonicalKey(state));

  let branchingSum = 0;
  let branchingCounted = 0;
  let deadEnds = 0;
  let solvable = false;
  let solveStateCount = 0;

  while (queue.length > 0 && seen.size < cap) {
    const cur = queue.shift()!;
    const taps = legalTaps(cur);

    if (isWon(cur)) {
      solvable = true;
      solveStateCount++;
      continue;
    }

    branchingSum += taps.length;
    branchingCounted++;

    if (taps.length === 0) {
      deadEnds++;
      continue;
    }

    for (const id of taps) {
      const r = tap(cur, id);
      if (!r.ok) continue;
      const key = canonicalKey(r.next);
      if (!seen.has(key)) {
        seen.add(key);
        queue.push(r.next);
      }
    }
  }

  return {
    solvable,
    branchingAvg: branchingCounted ? branchingSum / branchingCounted : 0,
    deadEndRatio: branchingCounted ? deadEnds / branchingCounted : 0,
    reachableStates: seen.size,
    hasUniqueSolution: solveStateCount === 1,
  };
}

export function findSolution(state: BoardState, cap = 200_000): number[] | null {
  type Node = { state: BoardState; path: number[] };
  const seen = new Set<string>();
  const stack: Node[] = [{ state, path: [] }];
  seen.add(canonicalKey(state));

  while (stack.length > 0 && seen.size < cap) {
    const { state: cur, path } = stack.pop()!;
    if (isWon(cur)) return path;
    const taps = legalTaps(cur);
    for (const id of taps) {
      const r = tap(cur, id);
      if (!r.ok) continue;
      const key = canonicalKey(r.next);
      if (!seen.has(key)) {
        seen.add(key);
        stack.push({ state: r.next, path: [...path, id] });
      }
    }
  }
  return null;
}
