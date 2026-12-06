"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { WidgetProps } from "../Grid";
import { Icon } from "../Icon";
import { fade, RollingText, Swap } from "../motion";
import { Squircle } from "../Squircle";
import { Tile } from "../Tile";
import { formatClock, usePomodoro } from "./usePomodoro";
import s from "./Pomodoro.module.css";

// Dial geometry, fitted to the Figma "Dial ticks" vector: ticks sit on a
// superellipse (n = 9) that hugs the squircle tile.
const SIZE = 212.268;
const C = SIZE / 2;
const N = 9;

function onRing(deg: number, a: number) {
  const t = (deg * Math.PI) / 180;
  const dx = Math.sin(t);
  const dy = -Math.cos(t);
  const r = a / Math.pow(Math.abs(dx) ** N + Math.abs(dy) ** N, 1 / N);
  // rounded so server and client render identical attributes
  return [+(C + dx * r).toFixed(3), +(C + dy * r).toFixed(3)] as const;
}

const ticks = Array.from({ length: 60 }, (_, i) => {
  const major = i % 5 === 0;
  const [x1, y1] = onRing(i * 6, major ? 105 : 105.38);
  const [x2, y2] = onRing(i * 6, major ? 91 : 98.62);
  return { i, major, x1, y1, x2, y2 };
});

export function Pomodoro({ delay }: WidgetProps) {
  const p = usePomodoro();
  const [hover, setHover] = useState(false);
  const [resetting, setResetting] = useState(false);
  // The dial is a seconds lap: one full turn = one minute of the countdown,
  // so the accent fill visibly moves every second. Digits stay real.
  const secondsPassed = p.ready ? (60 - (p.remaining % 60)) % 60 : 28;
  const passed = (i: number) => i !== 0 && i <= secondsPassed;

  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(resetTimer.current), []);
  const sweepBack = () => {
    setResetting(true);
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setResetting(false), 900);
  };
  const onReset = () => {
    sweepBack();
    p.reset();
  };

  // New minute: the lap empties with a counter-clockwise sweep.
  const prevSeconds = useRef(secondsPassed);
  useEffect(() => {
    if (secondsPassed < prevSeconds.current - 1) sweepBack();
    prevSeconds.current = secondsPassed;
  }, [secondsPassed]);

  return (
    <Tile
      delay={delay}
      label="Pomodoro timer"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          p.toggle();
        }
      }}
    >
      <svg
        className={s.dial}
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        aria-hidden
        data-resetting={resetting || undefined}
      >
        {ticks.map((t) => {
          const on = passed(t.i);
          return (
            <line
              key={t.i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              className={s.tick}
              data-major={t.major || undefined}
              data-on={on || undefined}
              style={{
                // Reset sweeps back counter-clockwise; filling is instant.
                transitionDelay: resetting ? `${(60 - ((t.i + 59) % 60)) * 9}ms` : "0ms",
              }}
            />
          );
        })}
      </svg>

      <div
        className={s.center}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHover(false)}
        onClick={(e) => {
          // Touch: tap reveals the controls instead of hovering
          if ((e.nativeEvent as PointerEvent).pointerType !== "mouse") setHover((h) => !h);
        }}
      >
        <motion.div
          className={s.time}
          initial={false}
          animate={{ opacity: !p.ready || hover ? 0 : p.running ? 1 : 0.45 }}
          transition={fade}
        >
          <RollingText value={p.ready ? formatClock(p.remaining) : "27:32"} />
        </motion.div>

        <AnimatePresence>
          {hover && (
            <motion.div
              className={s.controls}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
            >
              <CtrlButton
                label={p.running ? "Pause" : "Resume"}
                onClick={(e) => {
                  e.stopPropagation();
                  p.toggle();
                }}
              >
                <Swap id={p.running ? "pause" : "play"}>
                  <Icon name={p.running ? "pause" : "play"} size={20} />
                </Swap>
              </CtrlButton>
              <CtrlButton
                label="New session"
                spin
                onClick={(e) => {
                  e.stopPropagation();
                  onReset();
                }}
              >
                <Icon name="refresh" size={20} />
              </CtrlButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className={`${s.session} mono`}>
        {p.running || !p.ready ? (
          <>
            Session <RollingText value={String(p.session)} /> of {p.sessions}
          </>
        ) : (
          "Paused"
        )}
      </p>
    </Tile>
  );
}

function CtrlButton({
  label,
  onClick,
  spin,
  children,
}: {
  label: string;
  onClick: (e: React.MouseEvent) => void;
  spin?: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.button
      aria-label={label}
      title={label}
      onClick={onClick}
      className={s.ctrl}
      data-spin={spin || undefined}
    >
      <Squircle radius={10} width={40} height={40} className={s.ctrlBg}>
        {children}
      </Squircle>
    </motion.button>
  );
}
