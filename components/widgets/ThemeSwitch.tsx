"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { WidgetProps } from "../Grid";
import { fade, glide } from "../motion";
import { Squircle } from "../Squircle";
import { Tile, TileLabel } from "../Tile";
import { useTheme } from "../theme";
import s from "./ThemeSwitch.module.css";

export function ThemeSwitch({ delay }: WidgetProps) {
  const { theme, toggle } = useTheme();
  const [pressed, setPressed] = useState(false);
  const light = theme === "light";
  const word = light ? "Light" : "Dark";

  return (
    <Tile delay={delay} label="Appearance" className={s.tileWrap}>
      <TileLabel
        title="System"
        value={
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={word}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
            >
              {word}
            </motion.span>
          </AnimatePresence>
        }
      />

      <button
        className={s.hit}
        role="switch"
        aria-checked={light}
        aria-label="Light mode"
        onClick={toggle}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
      >
        <span className="sr-only" aria-live="polite">
          {word} mode
        </span>
        <Squircle
          radius={8}
          width={72}
          height={36}
          className={s.track}
          animate={{ backgroundColor: light ? "#C6F432" : "#3D3E40" }}
          transition={fade}
        >
          <Squircle
            radius={6}
            className={s.knob}
            initial={false}
            // iOS-style: the knob stretches toward where it's going while pressed
            animate={{
              x: light ? (pressed ? 30 : 36) : 0,
              width: pressed ? 38 : 32,
            }}
            transition={glide}
            style={{ position: "absolute" }}
          />
        </Squircle>
      </button>
    </Tile>
  );
}
