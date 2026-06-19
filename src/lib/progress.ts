const KEY = "arrow-out:progress:v1";

export interface Progress {
  solved: number[];
  highestUnlocked: number;
}

const empty: Progress = { solved: [], highestUnlocked: 1 };

export function loadProgress(): Progress {
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      solved: Array.isArray(parsed.solved) ? parsed.solved : [],
      highestUnlocked:
        typeof parsed.highestUnlocked === "number"
          ? parsed.highestUnlocked
          : 1,
    };
  } catch {
    return empty;
  }
}

export function saveProgress(p: Progress) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(p));
}

export function markSolved(levelId: number, totalLevels: number): Progress {
  const cur = loadProgress();
  const solved = cur.solved.includes(levelId)
    ? cur.solved
    : [...cur.solved, levelId];
  const highestUnlocked = Math.min(
    Math.max(cur.highestUnlocked, levelId + 1),
    totalLevels
  );
  const next = { solved, highestUnlocked };
  saveProgress(next);
  return next;
}

export function isUnlocked(levelId: number, p: Progress): boolean {
  return levelId <= p.highestUnlocked;
}

export function isSolved(levelId: number, p: Progress): boolean {
  return p.solved.includes(levelId);
}
