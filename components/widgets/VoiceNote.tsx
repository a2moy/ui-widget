"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { voice } from "@/data/day";
import type { WidgetProps } from "../Grid";
import { Icon } from "../Icon";
import { fade, RollingText, Swap, tween } from "../motion";
import { Squircle } from "../Squircle";
import { Tile, TileLabel } from "../Tile";
import s from "./VoiceNote.module.css";

type Phase = "idle" | "rec" | "sent";
const BARS = 16;
const MIN_H = 8;
const MAX_H = 84;

/** Cheap smooth noise: a few detuned sines per bar. */
const seeds = Array.from({ length: BARS }, () => [Math.random() * 6, 1.3 + Math.random() * 2.2, 2.9 + Math.random() * 3]);

export function VoiceNote({ delay }: WidgetProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const heights = useRef<number[]>(Array(BARS).fill(MIN_H));

  // Fake microphone: speech-like bursts (syllables) modulating per-bar noise.
  useEffect(() => {
    if (phase !== "rec") return;
    let raf = 0;
    const start = performance.now();
    let burst = 0.6;
    let burstTarget = 1;
    let nextSyllable = 0;
    let last = start;
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      // Frame-rate independent smoothing (same feel at 60 and 120 Hz).
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (t > nextSyllable) {
        // new syllable: loud, quiet or a short pause
        const r = Math.random();
        burstTarget = r < 0.12 ? 0.1 : r < 0.4 ? 0.6 : 1;
        nextSyllable = t + 0.09 + Math.random() * 0.17;
      }
      burst += (burstTarget - burst) * (1 - Math.exp(-dt * 22));
      // Envelope follower: quick attack, firm release. No floaty drift.
      const attack = 1 - Math.exp(-dt * 38);
      const release = 1 - Math.exp(-dt * 16);
      for (let i = 0; i < BARS; i++) {
        const [ph, f1, f2] = seeds[i];
        const n = 0.5 + 0.3 * Math.sin(t * f1 * 5 + ph) + 0.2 * Math.sin(t * f2 * 7 + ph * 2);
        // centre bars a bit louder, like the Figma silhouette
        const shape = 0.65 + 0.35 * Math.sin((i / (BARS - 1)) * Math.PI);
        const target = MIN_H + (MAX_H - MIN_H) * Math.min(1, n * burst * shape * 1.15);
        const cur = heights.current[i];
        const h = cur + (target - cur) * (target > cur ? attack : release);
        heights.current[i] = h;
        const el = bars.current[i];
        if (el) el.style.height = `${h.toFixed(1)}px`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  useEffect(() => {
    if (phase !== "rec") return;
    setSeconds(0);
    const id = setInterval(() => setSeconds((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== "sent") return;
    const id = setTimeout(() => setPhase("idle"), 1700);
    return () => clearTimeout(id);
  }, [phase]);

  const record = () => {
    heights.current = Array(BARS).fill(MIN_H);
    setPhase("rec");
  };

  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  // The wave only lives while recording; on send it simply fades away.
  const showWave = phase === "rec";

  return (
    <Tile delay={delay} label="Voice note">
      <TileLabel title={voice.title} value={voice.subject} />
      <span className="sr-only" aria-live="assertive">
        {phase === "rec" ? "Recording" : phase === "sent" ? "Voice note sent" : ""}
      </span>

      <AnimatePresence>
        {showWave && (
          <motion.div
            key="wave"
            className={s.wave}
            initial="hidden"
            animate="live"
            exit="hidden"
          >
            {Array.from({ length: BARS }, (_, i) => {
              return (
                <motion.span
                  key={i}
                  className={s.barSlot}
                  variants={{
                    hidden: { opacity: 0, transition: fade },
                    live: { opacity: 1, transition: fade },
                  }}
                >
                  <span
                    ref={(el) => {
                      bars.current[i] = el;
                    }}
                    className={s.bar}
                  />
                </motion.span>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <div className={s.footer}>
        <AnimatePresence mode="popLayout" initial={false}>
          {phase === "idle" ? (
            <motion.span
              key="hint"
              className={s.hint}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
            >
              Tap to record
            </motion.span>
          ) : (
            <motion.span
              key="timer"
              className={`${s.timer} mono`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
            >
              {phase === "sent" ? (
                "Sent"
              ) : (
                <>
                  <span className={s.recDot} />
                  <RollingText value={clock} />
                </>
              )}
            </motion.span>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {phase === "rec" && (
            <motion.button
              key="delete"
              className={s.delete}
              aria-label="Delete recording"
              onClick={() => setPhase("idle")}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
            >
              <Squircle radius={8} width={34} height={34} className={s.deleteBg}>
                <Icon name="delete" size={24} />
              </Squircle>
            </motion.button>
          )}
        </AnimatePresence>

        <motion.button
          className={s.main}
          aria-label={phase === "idle" ? "Record" : phase === "rec" ? "Send" : "Sent"}
          onClick={() => (phase === "idle" ? record() : phase === "rec" ? setPhase("sent") : undefined)}
          transition={tween.fast}
        >
          <Squircle radius={8} width={34} height={34} className={s.mainBg}>
            <Swap id={phase}>
              <Icon name={phase === "idle" ? "mic" : phase === "rec" ? "send" : "check"} size={24} color="var(--on-accent)" />
            </Swap>
          </Squircle>
        </motion.button>
      </div>
    </Tile>
  );
}
