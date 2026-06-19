export type Direction = "N" | "E" | "S" | "W";

export const DIRECTIONS: Direction[] = ["N", "E", "S", "W"];

export const DELTA: Record<Direction, { dx: number; dy: number }> = {
  N: { dx: 0, dy: -1 },
  E: { dx: 1, dy: 0 },
  S: { dx: 0, dy: 1 },
  W: { dx: -1, dy: 0 },
};

export interface Arrow {
  id: number;
  x: number;
  y: number;
  dir: Direction;
}

export interface BoardState {
  w: number;
  h: number;
  arrows: Arrow[];
}

export interface Level {
  id: number;
  w: number;
  h: number;
  arrows: { x: number; y: number; dir: Direction }[];
  difficulty: Difficulty;
  arrowCount: number;
  branchingAvg?: number;
  deadEndRatio?: number;
}

export type Difficulty =
  | "tutorial"
  | "easy"
  | "medium"
  | "hard"
  | "expert";

export interface LevelIndexEntry {
  id: number;
  difficulty: Difficulty;
  w: number;
  h: number;
  arrowCount: number;
}

export type TapResult =
  | { ok: true; next: BoardState }
  | { ok: false; reason: "blocked" | "no-arrow"; blockerId?: number };
