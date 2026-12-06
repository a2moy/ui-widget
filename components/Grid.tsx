"use client";

import { MotionConfig } from "motion/react";
import { useEffect, useState, type ComponentType } from "react";
import { ThemeProvider } from "./theme";
import { TILE } from "./Tile";
import styles from "./Grid.module.css";
import { Todo } from "./widgets/Todo";
import { Pomodoro } from "./widgets/Pomodoro";
import { Music } from "./widgets/Music";
import { FontTile } from "./widgets/FontTile";
import { Huddle } from "./widgets/Huddle";
import { VoiceNote } from "./widgets/VoiceNote";
import { Pipette } from "./widgets/Pipette";
import { Contrast } from "./widgets/Contrast";
import { Comments } from "./widgets/Comments";
import { ContextMeter } from "./widgets/ContextMeter";
import { Deploy } from "./widgets/Deploy";
import { ThemeSwitch } from "./widgets/ThemeSwitch";

export type WidgetProps = { delay: number };

const widgets: ComponentType<WidgetProps>[] = [
  Todo, Pomodoro, Music, FontTile,
  Huddle, VoiceNote, Pipette, Contrast,
  Comments, ContextMeter, Deploy, ThemeSwitch,
];

const GAP = 16;
const STEP = 80; // ms per grid step in the theme cascade

export function Grid() {
  const [cols, setCols] = useState(4);
  const [scale, setScale] = useState(1);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const fit = () => {
      // clientWidth, not innerWidth: innerWidth grows with overflowing content.
      const vw = document.documentElement.clientWidth;
      const vh = document.documentElement.clientHeight;
      const c = vw < 640 ? 2 : 4;
      const rows = Math.ceil(widgets.length / c);
      const w = c * TILE + (c - 1) * GAP;
      const h = rows * TILE + (rows - 1) * GAP;
      const pad = c === 2 ? 32 : 64;
      const sx = (vw - pad) / w;
      // On desktop fit the whole grid in the viewport; on mobile let it scroll.
      const sy = c === 4 ? (vh - pad) / h : Infinity;
      setCols(c);
      // Designed at 220px; allow a touch of growth on big screens only.
      setScale(Math.min(1.1, sx, sy));
    };
    fit();
    window.addEventListener("resize", fit);
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onMq = () => setReduced(mq.matches);
    mq.addEventListener("change", onMq);
    return () => {
      window.removeEventListener("resize", fit);
      mq.removeEventListener("change", onMq);
    };
  }, []);

  // Manhattan distance from the switch (last tile) → transition delay.
  const last = widgets.length - 1;
  const sr = Math.floor(last / cols);
  const sc = last % cols;

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <main className={styles.stage}>
          <div
            className={styles.grid}
            style={{ gridTemplateColumns: `repeat(${cols}, ${TILE}px)`, zoom: scale }}
          >
            {widgets.map((W, i) => {
              const d = Math.abs(Math.floor(i / cols) - sr) + Math.abs((i % cols) - sc);
              return <W key={i} delay={reduced ? 0 : d * STEP} />;
            })}
          </div>
        </main>
      </MotionConfig>
    </ThemeProvider>
  );
}
