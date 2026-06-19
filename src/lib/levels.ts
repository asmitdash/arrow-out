import { Difficulty, Level, LevelIndexEntry } from "@/game/types";

export async function fetchIndex(): Promise<LevelIndexEntry[]> {
  const res = await fetch("/levels/index.json", { cache: "force-cache" });
  if (!res.ok) throw new Error("failed to load level index");
  return res.json();
}

export async function fetchLevel(id: number): Promise<Level> {
  const padded = String(id).padStart(4, "0");
  const res = await fetch(`/levels/${padded}.json`, { cache: "force-cache" });
  if (!res.ok) throw new Error(`failed to load level ${id}`);
  return res.json();
}

export const DIFFICULTY_ORDER: Difficulty[] = [
  "tutorial",
  "easy",
  "medium",
  "hard",
  "expert",
];

export const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  tutorial: "#22c55e",
  easy: "#3b82f6",
  medium: "#a855f7",
  hard: "#f97316",
  expert: "#ef4444",
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  tutorial: "Tutorial",
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  expert: "Expert",
};
