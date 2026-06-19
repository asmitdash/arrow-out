"use client";

import { useRef, useState } from "react";
import { Arrow, BoardState, DELTA, Direction } from "@/game/types";
import { tap } from "@/game/engine";

interface BoardProps {
  state: BoardState;
  onTap: (next: BoardState) => void;
  disabled?: boolean;
}

const ARROW_PATH = "M 0 -7 L 6 4 L 2 4 L 2 7 L -2 7 L -2 4 L -6 4 Z";

const ROTATION: Record<Direction, number> = {
  N: 0,
  E: 90,
  S: 180,
  W: 270,
};

export function Board({ state, onTap, disabled }: BoardProps) {
  const cell = 64;
  const padding = 8;
  const w = state.w * cell + padding * 2;
  const h = state.h * cell + padding * 2;

  const [flying, setFlying] = useState<{ id: number; dx: number; dy: number } | null>(
    null
  );
  const [bumped, setBumped] = useState<{ id: number; dx: number; dy: number } | null>(
    null
  );
  const animTimer = useRef<number | null>(null);

  function handleArrow(arrow: Arrow) {
    if (disabled || flying) return;
    const result = tap(state, arrow.id);
    if (result.ok) {
      const { dx, dy } = DELTA[arrow.dir];
      // distance to off-board (exit point)
      let dist = 0;
      if (dx !== 0) {
        dist = dx > 0 ? state.w - arrow.x : -(arrow.x + 1);
      } else {
        dist = dy > 0 ? state.h - arrow.y : -(arrow.y + 1);
      }
      const flyDx = dx * Math.abs(dist) * cell;
      const flyDy = dy * Math.abs(dist) * cell;
      setFlying({ id: arrow.id, dx: flyDx, dy: flyDy });
      if (animTimer.current) window.clearTimeout(animTimer.current);
      animTimer.current = window.setTimeout(() => {
        setFlying(null);
        onTap(result.next);
      }, 580);
    } else if (result.reason === "blocked") {
      const { dx, dy } = DELTA[arrow.dir];
      setBumped({ id: arrow.id, dx: dx * 14, dy: dy * 14 });
      if (animTimer.current) window.clearTimeout(animTimer.current);
      animTimer.current = window.setTimeout(() => setBumped(null), 320);
    }
  }

  return (
    <svg
      className="board-svg"
      viewBox={`0 0 ${w} ${h}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* board background */}
      <rect
        x={padding / 2}
        y={padding / 2}
        width={w - padding}
        height={h - padding}
        rx={12}
        fill="var(--board)"
        stroke="var(--grid)"
      />
      {/* grid cells */}
      {Array.from({ length: state.h }).map((_, gy) =>
        Array.from({ length: state.w }).map((__, gx) => (
          <rect
            key={`${gx}-${gy}`}
            x={padding + gx * cell + 2}
            y={padding + gy * cell + 2}
            width={cell - 4}
            height={cell - 4}
            rx={8}
            fill="rgba(255,255,255,0.02)"
            stroke="rgba(255,255,255,0.04)"
          />
        ))
      )}
      {/* arrows */}
      {state.arrows.map((a) => {
        const cx = padding + a.x * cell + cell / 2;
        const cy = padding + a.y * cell + cell / 2;
        const isFly = flying?.id === a.id;
        const isBump = bumped?.id === a.id;
        const cls = `arrow-cell${isFly ? " flying" : ""}${isBump ? " bumped" : ""}`;
        const transform = isFly
          ? `translate(${flying!.dx}px, ${flying!.dy}px)`
          : undefined;
        const style: React.CSSProperties = {
          transformOrigin: `${cx}px ${cy}px`,
        };
        if (isFly) style.transform = transform;
        if (isBump) {
          (style as Record<string, unknown>)["--bdx"] = `${bumped!.dx}px`;
          (style as Record<string, unknown>)["--bdy"] = `${bumped!.dy}px`;
        }
        return (
          <g
            key={a.id}
            className={cls}
            style={style}
            onClick={() => handleArrow(a)}
            onTouchStart={(e) => {
              e.preventDefault();
              handleArrow(a);
            }}
          >
            {/* hit area */}
            <rect
              x={cx - cell / 2 + 4}
              y={cy - cell / 2 + 4}
              width={cell - 8}
              height={cell - 8}
              rx={8}
              fill="rgba(56, 189, 248, 0.08)"
              stroke="var(--accent)"
              strokeOpacity={0.4}
            />
            <g transform={`translate(${cx}, ${cy}) rotate(${ROTATION[a.dir]}) scale(2.6)`}>
              <path d={ARROW_PATH} fill="var(--accent)" />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
