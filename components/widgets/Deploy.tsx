"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { deploy } from "@/data/day";
import type { WidgetProps } from "../Grid";
import { Icon } from "../Icon";
import { fade } from "../motion";
import { Squircle } from "../Squircle";
import { Tile, TileLabel } from "../Tile";
import s from "./Deploy.module.css";

type Phase = "idle" | "running" | "done";
const STEP_TOP = [50, 70, 91, 113]; // Figma

export function Deploy({ delay }: WidgetProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [step, setStep] = useState(0); // index of the step in progress
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const start = () => {
    clear();
    setPhase("running");
    setStep(0);
    let t = 250;
    deploy.durations.forEach((d, i) => {
      t += d;
      timers.current.push(setTimeout(() => setStep(i + 1), t));
    });
    timers.current.push(
      setTimeout(() => setPhase("done"), t + 500),
    );
  };

  const reset = () => {
    clear();
    setPhase("idle");
    setStep(0);
  };

  const busy = phase === "running";

  return (
    <Tile delay={delay} label="Deploy">
      <TileLabel title="Deploy" value={deploy.project} />
      <span className="sr-only" aria-live="assertive">
        {phase === "running" ? deploy.steps[Math.min(step, deploy.steps.length - 1)] : phase === "done" ? `Ready in ${deploy.readyIn}` : ""}
      </span>

      {/* Preview card: skeleton before, "live" site after */}
      <AnimatePresence>
        {phase !== "running" && (
          <motion.div
            key="preview"
            className={s.previewPos}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
          >
            <Squircle radius={16} width={196} height={106} className={s.preview} data-live={phase === "done" || undefined}>
              <span className={s.sk} style={{ left: 12, top: 12, width: 67 }} />
              <span className={s.sk} style={{ left: 12, top: 31, width: 114 }} />
              <span className={s.sk} style={{ left: 12, top: 84, width: 67 }} />
              <span className={s.sk} style={{ left: 152, top: 84, width: 32 }} />
              <AnimatePresence>
                {phase === "done" && (
                  <motion.span
                    className={s.live}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={fade}
                  >
                    <Squircle radius={4} className={s.liveBg}>
                      <span className={s.liveDot} />
                      <span className="mono">Live</span>
                    </Squircle>
                  </motion.span>
                )}
              </AnimatePresence>
            </Squircle>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Steps log */}
      <AnimatePresence>
        {busy &&
          deploy.steps.map((label, i) =>
            i <= step ? (
              <motion.div
                key={label}
                className={s.step}
                style={{ top: STEP_TOP[i] }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
              >
                <motion.span
                  className={s.line}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                />
                <Typed text={label} />
                <span className={s.status}>
                  <AnimatePresence mode="popLayout" initial={false}>
                    {i < step ? (
                      <motion.span
                        key="ok"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={fade}
                        style={{ display: "grid" }}
                      >
                        <Icon name="checkCircle" size={8} color="var(--accent-ink)" />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="spin"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ ...fade, delay: label.length * 0.018 }}
                        style={{ display: "grid", animation: "spin 0.8s linear infinite" }}
                      >
                        <Icon name="progress" size={8} color="var(--accent-ink)" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </motion.div>
            ) : null,
          )}
      </AnimatePresence>

      <motion.button
        className={s.button}
        onClick={phase === "idle" ? start : phase === "done" ? reset : undefined}
        aria-disabled={busy}
      >
        <Squircle
          radius={8}
          width={180}
          height={36}
          className={s.buttonBg}
          animate={{ backgroundColor: busy ? "var(--busy)" : "#C6F432" }}
          transition={fade}
        >
          {busy && <span className={s.shimmer} />}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={phase}
              className={s.buttonLabel}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
              style={{ color: busy ? "var(--text-1)" : "var(--on-accent)" }}
            >
              {phase === "idle" && "Deploy"}
              {phase === "running" && (
                <>
                  Deploy in progress <Dots />
                </>
              )}
              {phase === "done" && (
                <>
                  <Icon name="check" size={14} />
                  Ready · {deploy.readyIn}
                </>
              )}
            </motion.span>
          </AnimatePresence>
        </Squircle>

      </motion.button>
    </Tile>
  );
}

/** Text that types itself in, with a caret while typing. */
function Typed({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= text.length) return;
    const id = setTimeout(() => setN((x) => x + 1), 18);
    return () => clearTimeout(id);
  }, [n, text.length]);
  return (
    <span className={`${s.text} mono`}>
      {text.slice(0, n)}
      {n < text.length && <span className={s.caret} />}
    </span>
  );
}

function Dots() {
  return (
    <span className={s.dots} aria-hidden>
      <i>.</i>
      <i>.</i>
      <i>.</i>
    </span>
  );
}
