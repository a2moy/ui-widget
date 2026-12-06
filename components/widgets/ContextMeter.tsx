"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { context } from "@/data/day";
import type { WidgetProps } from "../Grid";
import { Icon } from "../Icon";
import { fade, glide, RollingText } from "../motion";
import { Squircle, squircleClip } from "../Squircle";
import { Tile, TileLabel } from "../Tile";
import s from "./ContextMeter.module.css";

const COLS = 13;
const ROWS = 7;
const DOTS = COLS * ROWS;
const DOT_CLIP = squircleClip(10, 10, 2);
const dotX = (c: number) => 20 + (c * 170) / (COLS - 1);
const dotY = (r: number) => 106 + r * 14;

type Cat = { id: string; label: string; tokens: number };
type Phase = "idle" | "compacting" | "done";

const fmt = (t: number) => `${(t / 1000).toFixed(1)}K`;

/** Shrink categories to a new total: chat and files give up most. */
function compacted(cats: Cat[], to: number): Cat[] {
  const keep: Record<string, number> = { system: 1, memory: 1, tools: 0.3, files: 0.32, chat: 0.33 };
  const raw = cats.map((c) => ({ ...c, tokens: c.tokens * (keep[c.id] ?? 0.5) }));
  const sum = raw.reduce((a, c) => a + c.tokens, 0);
  return raw.map((c) => ({ ...c, tokens: Math.round((c.tokens / sum) * to) }));
}

export function ContextMeter({ delay }: WidgetProps) {
  const [cats, setCats] = useState<Cat[]>(context.categories);
  const [phase, setPhase] = useState<Phase>("idle");
  const [hover, setHover] = useState<{ cat: string; dot: number } | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [before, setBefore] = useState(0); // filled dots before compacting, for the drain

  const used = cats.reduce((a, c) => a + c.tokens, 0);
  const filled = Math.round((used / context.total) * DOTS);

  // Each filled dot belongs to a category, in order.
  const owner = useMemo(() => {
    const out: string[] = [];
    let acc = 0;
    for (const c of cats) {
      acc += c.tokens;
      const upto = Math.round((acc / context.total) * DOTS);
      while (out.length < upto) out.push(c.id);
    }
    return out;
  }, [cats]);

  // The session keeps talking: chat slowly grows so Compact stays meaningful.
  useEffect(() => {
    if (phase !== "idle") return;
    const id = setInterval(() => {
      setCats((cs) => {
        const total = cs.reduce((a, c) => a + c.tokens, 0);
        if (total > context.total * 0.92) return cs;
        return cs.map((c) => (c.id === "chat" ? { ...c, tokens: c.tokens + 300 + Math.round(Math.random() * 500) } : c));
      });
    }, 5000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const compact = () => {
    if (phase !== "idle") return;
    setHover(null);
    setBefore(filled);
    setPhase("compacting");
    timers.current.push(
      setTimeout(() => {
        setCats((cs) => compacted(cs, context.compactedTo + Math.round(Math.random() * 4000)));
        setPhase("done");
      }, 420),
      setTimeout(() => setPhase("idle"), 2600),
    );
  };

  const hovered = hover ? cats.find((c) => c.id === hover.cat) : null;
  const shown = hovered ? hovered.tokens : used;

  return (
    <Tile delay={delay} label="Context window" onPointerLeave={() => setHover(null)}>
      <TileLabel title="Context Session" />
      <span className="sr-only" aria-live="polite">
        {phase === "done" ? `Compacted to ${fmt(used)} tokens` : ""}
      </span>

      <motion.button
        className={s.compact}
        onClick={compact}
        disabled={phase !== "idle"}
        transition={glide}
        layout
      >
        <Squircle radius={11} className={s.compactBg} data-phase={phase}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={phase}
              className={s.compactLabel}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
            >
              {phase === "idle" && "Compact"}
              {phase === "compacting" && (
                <>
                  <Icon name="progress" size={10} style={{ animation: "spin 0.7s linear infinite" }} />
                  Compacting
                </>
              )}
              {phase === "done" && (
                <>
                  <Icon name="check" size={11} />
                  Done
                </>
              )}
            </motion.span>
          </AnimatePresence>
        </Squircle>
      </motion.button>

      <p className={s.amount}>
        <RollingText value={fmt(shown)} direction={phase === "done" ? -1 : 1} className={s.used} />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={hovered ? hovered.label : "total"}
            className={s.of}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
          >
            {hovered ? `in ${hovered.label.toLowerCase()}` : "of 200k"}
          </motion.span>
        </AnimatePresence>
      </p>

      <div className={s.field} data-squeeze={phase === "compacting" || undefined}>
        {Array.from({ length: DOTS }, (_, i) => {
          const r = Math.floor(i / COLS);
          const c = i % COLS;
          const on = i < filled;
          const cat = owner[i];
          const dim = hover && on && cat !== hover.cat;
          return (
            <span
              key={i}
              className={s.dot}
              data-on={on || undefined}
              data-dim={dim || undefined}
              style={{
                left: dotX(c),
                top: dotY(r),
                clipPath: DOT_CLIP,
                // Drain runs from the last filled dot backwards, one quick wave.
                transitionDelay:
                  phase === "done" && i >= filled && i < before
                    ? `${(before - 1 - i) * 6}ms`
                    : "0ms",
              }}
              onPointerEnter={() => on && cat && setHover({ cat, dot: i })}
              onPointerDown={() => on && cat && setHover({ cat, dot: i })}
            />
          );
        })}
      </div>

      <AnimatePresence>
        {hover && hovered && (
          <motion.div
            className={s.tipPos}
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              left: Math.min(168, Math.max(20, dotX(hover.dot % COLS) + 5)),
              top: dotY(Math.floor(hover.dot / COLS)) - 4,
            }}
            exit={{ opacity: 0, transition: fade }}
            transition={{ default: glide, opacity: fade }}
          >
            <Squircle radius={4} border={{ color: "var(--tile-border)" }} className={s.tip}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={hovered.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={fade}
                >
                  {hovered.label}
                </motion.span>
              </AnimatePresence>
            </Squircle>
          </motion.div>
        )}
      </AnimatePresence>
    </Tile>
  );
}
