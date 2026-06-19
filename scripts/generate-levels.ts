import * as fs from "node:fs";
import * as path from "node:path";
import { analyze } from "../src/game/solver";
import { Arrow, BoardState, DELTA, Difficulty, Direction, Level, LevelIndexEntry } from "../src/game/types";
import { arrowAt, inBounds } from "../src/game/engine";

const DIRS: Direction[] = ["N", "E", "S", "W"];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function pick<T>(arr: T[], r: () => number): T {
  return arr[Math.floor(r() * arr.length)];
}

function shuffle<T>(arr: T[], r: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface ReverseStep {
  arrow: Arrow;
}

function reverseConstruct(
  w: number,
  h: number,
  targetCount: number,
  r: () => number
): BoardState | null {
  const state: BoardState = { w, h, arrows: [] };
  let nextId = 1;
  let attempts = 0;
  const maxAttempts = targetCount * 30;

  while (state.arrows.length < targetCount && attempts < maxAttempts) {
    attempts++;
    const dir = pick(DIRS, r);
    const { dx, dy } = DELTA[dir];

    // Edge cell on the EXIT side (the cell the arrow would step onto leaving the board).
    // Actually: pick the cell on the board adjacent to the exit edge, i.e. the LAST in-board cell along dir.
    const edgeCells: { x: number; y: number }[] = [];
    if (dir === "N") {
      for (let x = 0; x < w; x++) edgeCells.push({ x, y: 0 });
    } else if (dir === "S") {
      for (let x = 0; x < w; x++) edgeCells.push({ x, y: h - 1 });
    } else if (dir === "W") {
      for (let y = 0; y < h; y++) edgeCells.push({ x: 0, y });
    } else if (dir === "E") {
      for (let y = 0; y < h; y++) edgeCells.push({ x: w - 1, y });
    }

    const cells = shuffle(edgeCells, r);
    let placed = false;
    for (const start of cells) {
      // Walk inward (opposite to dir) and pick a random distance.
      // Inward means -dx, -dy.
      const path: { x: number; y: number }[] = [];
      let cx = start.x;
      let cy = start.y;
      while (inBounds(state, cx, cy) && !arrowAt(state, cx, cy)) {
        path.push({ x: cx, y: cy });
        cx -= dx;
        cy -= dy;
      }
      if (path.length === 0) continue;

      // pick a random spot in the path. weight toward farther from edge for harder placements.
      const idx = Math.floor(r() * path.length);
      const place = path[idx];

      // Check that path from `place` along dir to (and off) the edge is empty.
      // path entries up to idx are from the edge inward, so cells closer to the edge along dir are path[0..idx-1]; they are empty by definition. Confirm.
      let lineClear = true;
      let lx = place.x + dx;
      let ly = place.y + dy;
      while (inBounds(state, lx, ly)) {
        if (arrowAt(state, lx, ly)) {
          lineClear = false;
          break;
        }
        lx += dx;
        ly += dy;
      }
      if (!lineClear) continue;

      state.arrows.push({ id: nextId++, x: place.x, y: place.y, dir });
      placed = true;
      break;
    }
    if (!placed) {
      // try a different direction next loop
      continue;
    }
  }

  if (state.arrows.length < targetCount) return null;
  return state;
}

function classify(arrowCount: number, branchingAvg: number, deadEndRatio: number, w: number): Difficulty {
  if (arrowCount <= 4 && w <= 4) return "tutorial";
  if (arrowCount <= 7) return "easy";
  if (arrowCount <= 12) {
    if (deadEndRatio < 0.05 && branchingAvg > arrowCount * 0.5) return "easy";
    return "medium";
  }
  if (arrowCount <= 18) {
    if (deadEndRatio > 0.15) return "expert";
    return "hard";
  }
  return "expert";
}

interface BucketSpec {
  difficulty: Difficulty;
  count: number;
  picks: () => { w: number; h: number; arrowCount: number };
}

function makeBuckets(seed: () => number): BucketSpec[] {
  const intRange = (lo: number, hi: number) =>
    lo + Math.floor(seed() * (hi - lo + 1));
  return [
    {
      difficulty: "tutorial",
      count: 50,
      picks: () => {
        const size = intRange(3, 4);
        return { w: size, h: size, arrowCount: intRange(2, 4) };
      },
    },
    {
      difficulty: "easy",
      count: 100,
      picks: () => {
        const size = intRange(4, 5);
        return { w: size, h: size, arrowCount: intRange(4, 7) };
      },
    },
    {
      difficulty: "medium",
      count: 150,
      picks: () => {
        const size = intRange(5, 6);
        return { w: size, h: size, arrowCount: intRange(7, 12) };
      },
    },
    {
      difficulty: "hard",
      count: 150,
      picks: () => {
        const size = intRange(6, 7);
        return { w: size, h: size, arrowCount: intRange(12, 18) };
      },
    },
    {
      difficulty: "expert",
      count: 50,
      picks: () => {
        const size = intRange(7, 8);
        return { w: size, h: size, arrowCount: intRange(18, 25) };
      },
    },
  ];
}

function asciiRender(state: BoardState): string {
  const symbol: Record<Direction, string> = { N: "^", E: ">", S: "v", W: "<" };
  const grid: string[][] = Array.from({ length: state.h }, () =>
    Array.from({ length: state.w }, () => ".")
  );
  for (const a of state.arrows) grid[a.y][a.x] = symbol[a.dir];
  return grid.map((row) => row.join(" ")).join("\n");
}

async function main() {
  const seedArg = process.argv.find((a) => a.startsWith("--seed="));
  const seedVal = seedArg ? parseInt(seedArg.split("=")[1], 10) : 42;
  const r = rng(seedVal);

  const buckets = makeBuckets(r);
  const total = buckets.reduce((s, b) => s + b.count, 0);
  console.log(`Generating ${total} levels with seed ${seedVal}...`);

  const outDir = path.resolve(__dirname, "..", "public", "levels");
  fs.mkdirSync(outDir, { recursive: true });

  const index: LevelIndexEntry[] = [];
  let id = 1;
  let totalAttempts = 0;
  let totalRejected = 0;

  for (const bucket of buckets) {
    let made = 0;
    let attempts = 0;
    const targetCount = bucket.count;
    const seenKeys = new Set<string>();
    while (made < targetCount) {
      attempts++;
      totalAttempts++;
      if (attempts > targetCount * 100) {
        console.warn(
          `bucket ${bucket.difficulty}: hit attempt cap, ${made}/${targetCount} made`
        );
        break;
      }
      const { w, h, arrowCount } = bucket.picks();
      const state = reverseConstruct(w, h, arrowCount, r);
      if (!state) {
        totalRejected++;
        continue;
      }
      // dedupe identical layouts
      const key = state.arrows
        .map((a) => `${a.x},${a.y},${a.dir}`)
        .sort()
        .join("|");
      if (seenKeys.has(key)) {
        totalRejected++;
        continue;
      }
      // for analyze, cap depending on difficulty (avoid explosion on biggest boards)
      const cap =
        bucket.difficulty === "expert" || bucket.difficulty === "hard"
          ? 20_000
          : 100_000;
      const stats = analyze(state, cap);
      if (!stats.solvable) {
        totalRejected++;
        continue;
      }
      seenKeys.add(key);

      const difficulty = classify(arrowCount, stats.branchingAvg, stats.deadEndRatio, w);
      // Skip if classifier disagrees too strongly with the bucket
      if (difficulty !== bucket.difficulty) {
        // Allow easy↔medium and hard↔expert mismatches, otherwise reject
        const adjacent: Record<Difficulty, Difficulty[]> = {
          tutorial: ["tutorial", "easy"],
          easy: ["tutorial", "easy", "medium"],
          medium: ["easy", "medium", "hard"],
          hard: ["medium", "hard", "expert"],
          expert: ["hard", "expert"],
        };
        if (!adjacent[bucket.difficulty].includes(difficulty)) {
          totalRejected++;
          continue;
        }
      }

      const level: Level = {
        id,
        w: state.w,
        h: state.h,
        arrows: state.arrows.map(({ x, y, dir }) => ({ x, y, dir })),
        difficulty: bucket.difficulty,
        arrowCount,
        branchingAvg: Math.round(stats.branchingAvg * 100) / 100,
        deadEndRatio: Math.round(stats.deadEndRatio * 1000) / 1000,
      };
      const fname = `${String(id).padStart(4, "0")}.json`;
      fs.writeFileSync(path.join(outDir, fname), JSON.stringify(level));

      index.push({
        id,
        difficulty: bucket.difficulty,
        w: level.w,
        h: level.h,
        arrowCount: level.arrowCount,
      });
      id++;
      made++;
      if (id % 50 === 0) console.log(`  ... ${id - 1}/${total}`);
    }
    console.log(`bucket ${bucket.difficulty}: ${made}/${targetCount}`);
  }

  fs.writeFileSync(
    path.join(outDir, "index.json"),
    JSON.stringify(index)
  );
  console.log(`done — ${index.length} levels, ${totalRejected} rejected of ${totalAttempts} attempts`);

  // Print one sample from each bucket for sanity
  for (const diff of ["tutorial", "easy", "medium", "hard", "expert"] as Difficulty[]) {
    const sample = index.find((l) => l.difficulty === diff);
    if (!sample) continue;
    const raw = JSON.parse(
      fs.readFileSync(
        path.join(outDir, `${String(sample.id).padStart(4, "0")}.json`),
        "utf8"
      )
    ) as Level;
    const state: BoardState = {
      w: raw.w,
      h: raw.h,
      arrows: raw.arrows.map((a, i) => ({ ...a, id: i + 1 })),
    };
    console.log(`\n--- sample ${diff} (id=${sample.id}, ${raw.arrowCount} arrows on ${raw.w}x${raw.h}) ---`);
    console.log(asciiRender(state));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
