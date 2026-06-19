"use client";

import { Board } from "@/components/Board";
import { isWon } from "@/game/engine";
import { BoardState, Level } from "@/game/types";
import { fetchLevel, fetchIndex } from "@/lib/levels";
import { markSolved } from "@/lib/progress";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export default function PlayPage({ params }: { params: { id: string } }) {
  const id = parseInt(params.id, 10);
  const router = useRouter();

  const [level, setLevel] = useState<Level | null>(null);
  const [history, setHistory] = useState<BoardState[]>([]);
  const [current, setCurrent] = useState<BoardState | null>(null);
  const [won, setWon] = useState(false);
  const [totalLevels, setTotalLevels] = useState(0);

  useEffect(() => {
    setWon(false);
    fetchLevel(id)
      .then((lv) => {
        setLevel(lv);
        const initial: BoardState = {
          w: lv.w,
          h: lv.h,
          arrows: lv.arrows.map((a, i) => ({ ...a, id: i + 1 })),
        };
        setCurrent(initial);
        setHistory([]);
      })
      .catch((e) => {
        console.error(e);
        router.push("/");
      });
    fetchIndex().then((idx) => setTotalLevels(idx.length)).catch(() => {});
  }, [id, router]);

  const handleTap = useCallback(
    (next: BoardState) => {
      if (!current) return;
      setHistory((h) => [...h, current]);
      setCurrent(next);
      if (isWon(next)) {
        setTimeout(() => {
          if (totalLevels > 0) markSolved(id, totalLevels);
          setWon(true);
        }, 200);
      }
    },
    [current, id, totalLevels]
  );

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setCurrent(prev);
  };

  const handleRestart = () => {
    if (!level) return;
    setCurrent({
      w: level.w,
      h: level.h,
      arrows: level.arrows.map((a, i) => ({ ...a, id: i + 1 })),
    });
    setHistory([]);
    setWon(false);
  };

  if (!level || !current) {
    return (
      <main className="app">
        <header className="home-header">
          <p>Loading…</p>
        </header>
      </main>
    );
  }

  return (
    <main className="app game">
      <header className="game-header">
        <Link href="/" className="back">
          ← Levels
        </Link>
        <div className="level-title">Level {id}</div>
        <button
          className="icon-btn"
          aria-label="Restart"
          onClick={handleRestart}
          title="Restart"
        >
          ↻
        </button>
      </header>

      <div className="board-wrap">
        <Board state={current} onTap={handleTap} disabled={won} />
      </div>

      <div className="controls">
        <button
          className="btn"
          onClick={handleUndo}
          disabled={history.length === 0 || won}
        >
          Undo
        </button>
        <button className="btn" onClick={handleRestart}>
          Restart
        </button>
      </div>

      {won && (
        <div className="modal-bg">
          <div className="modal">
            <h2>Solved!</h2>
            <p>
              Level {id} cleared in {level.arrowCount} taps.
            </p>
            <div className="btn-row">
              <Link href="/" className="btn">
                Levels
              </Link>
              {id < totalLevels && (
                <Link href={`/play/${id + 1}`} className="btn primary">
                  Next →
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
