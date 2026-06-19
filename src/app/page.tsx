"use client";

import { useEffect, useState } from "react";
import { LevelIndexEntry, Difficulty } from "@/game/types";
import {
  fetchIndex,
  DIFFICULTY_COLOR,
  DIFFICULTY_LABEL,
  DIFFICULTY_ORDER,
} from "@/lib/levels";
import { isSolved, isUnlocked, loadProgress, Progress } from "@/lib/progress";
import Link from "next/link";

export default function Home() {
  const [index, setIndex] = useState<LevelIndexEntry[] | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    fetchIndex().then(setIndex).catch(console.error);
    setProgress(loadProgress());
  }, []);

  const buckets: Record<Difficulty, LevelIndexEntry[]> = {
    tutorial: [],
    easy: [],
    medium: [],
    hard: [],
    expert: [],
  };
  if (index) for (const lv of index) buckets[lv.difficulty].push(lv);

  const totalSolved = progress ? progress.solved.length : 0;
  const total = index?.length ?? 0;

  return (
    <main className="app">
      <header className="home-header">
        <h1>Arrow Out</h1>
        <p>
          {total > 0
            ? `${totalSolved} / ${total} solved`
            : "Loading levels…"}
        </p>
      </header>

      {DIFFICULTY_ORDER.map((diff) => {
        const levels = buckets[diff];
        if (levels.length === 0) return null;
        return (
          <section key={diff} className="bucket">
            <div className="bucket-header">
              <span>
                <span
                  className="bucket-dot"
                  style={{ background: DIFFICULTY_COLOR[diff] }}
                />
                {DIFFICULTY_LABEL[diff]}
              </span>
              <span>
                {progress
                  ? `${levels.filter((l) => isSolved(l.id, progress)).length}/${levels.length}`
                  : ""}
              </span>
            </div>
            <div className="level-grid">
              {levels.map((lv) => {
                const unlocked = progress ? isUnlocked(lv.id, progress) : lv.id === 1;
                const solved = progress ? isSolved(lv.id, progress) : false;
                const cls = `level-tile${solved ? " solved" : ""}${!unlocked ? " locked" : ""}`;
                return unlocked ? (
                  <Link key={lv.id} href={`/play/${lv.id}`} className={cls}>
                    {lv.id}
                  </Link>
                ) : (
                  <div key={lv.id} className={cls} aria-disabled>
                    {lv.id}
                    <span className="lock">🔒</span>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
