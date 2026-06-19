import { Arrow, BoardState, DELTA, TapResult } from "./types";

export function arrowAt(state: BoardState, x: number, y: number): Arrow | undefined {
  return state.arrows.find((a) => a.x === x && a.y === y);
}

export function inBounds(state: BoardState, x: number, y: number): boolean {
  return x >= 0 && x < state.w && y >= 0 && y < state.h;
}

export function tap(state: BoardState, arrowId: number): TapResult {
  const arrow = state.arrows.find((a) => a.id === arrowId);
  if (!arrow) return { ok: false, reason: "no-arrow" };

  const { dx, dy } = DELTA[arrow.dir];
  let x = arrow.x + dx;
  let y = arrow.y + dy;
  while (inBounds(state, x, y)) {
    const blocker = arrowAt(state, x, y);
    if (blocker) {
      return { ok: false, reason: "blocked", blockerId: blocker.id };
    }
    x += dx;
    y += dy;
  }

  return {
    ok: true,
    next: {
      ...state,
      arrows: state.arrows.filter((a) => a.id !== arrowId),
    },
  };
}

export function isWon(state: BoardState): boolean {
  return state.arrows.length === 0;
}

export function legalTaps(state: BoardState): number[] {
  const ids: number[] = [];
  for (const a of state.arrows) {
    if (tap(state, a.id).ok) ids.push(a.id);
  }
  return ids;
}

export function cloneState(state: BoardState): BoardState {
  return {
    w: state.w,
    h: state.h,
    arrows: state.arrows.map((a) => ({ ...a })),
  };
}

export function canonicalKey(state: BoardState): string {
  const sorted = [...state.arrows].sort((a, b) =>
    a.y !== b.y ? a.y - b.y : a.x - b.x
  );
  return sorted.map((a) => `${a.x},${a.y},${a.dir}`).join("|");
}
