"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { font } from "@/data/day";
import type { WidgetProps } from "../Grid";
import { localPoint, RollingText } from "../motion";
import { Squircle } from "../Squircle";
import { Tile } from "../Tile";
import s from "./FontTile.module.css";

// Slider geometry from the Figma: track y 21→199, 20px knob.
const TOP = 21;
const TRAVEL = 158;
const toY = (w: number) => TOP + ((w - font.min) / (font.max - font.min)) * TRAVEL;
const toW = (y: number) => font.min + Math.min(1, Math.max(0, (y - TOP - 10) / TRAVEL)) * (font.max - font.min);

export function FontTile({ delay }: WidgetProps) {
  const [weight, setWeight] = useState(font.initial);
  const [active, setActive] = useState(false);
  const target = useMotionValue(font.initial);
  // Glyph weight follows the knob through a critically damped spring: no overshoot.
  const smooth = useSpring(target, { stiffness: 380, damping: 40 });
  const variation = useTransform(smooth, (w) => `"wght" ${w.toFixed(1)}`);
  const knobY = useSpring(toY(font.initial), { stiffness: 900, damping: 60 });
  const fillH = useTransform(knobY, (y) => y - TOP + 10);
  const area = useRef<HTMLDivElement>(null);

  const set = (w: number) => {
    const clamped = Math.round(Math.min(font.max, Math.max(font.min, w)));
    target.set(clamped);
    knobY.set(toY(clamped));
    setWeight(clamped);
  };

  useEffect(() => {
    knobY.jump(toY(font.initial));
  }, [knobY]);

  const fromPointer = (e: React.PointerEvent) => {
    const tile = area.current?.parentElement;
    if (tile) set(toW(localPoint(e, tile).y));
  };

  // Label moves in steps of 100 so it doesn't flicker.
  const stepped = Math.round(weight / 100) * 100;

  return (
    <Tile
      delay={delay}
      label="Font weight"
      onWheel={(e) => set(weight + e.deltaY * 0.8)}
    >
      <motion.p className={s.aa} style={{ fontVariationSettings: variation }} aria-hidden>
        Aa
      </motion.p>
      <p className={s.name}>{font.name}</p>
      <p className={`${s.weight} mono`}>
        Weight <RollingText value={String(stepped)} />
      </p>

      <div
        ref={area}
        className={s.hit}
        role="slider"
        tabIndex={0}
        aria-label="Font weight"
        aria-valuemin={font.min}
        aria-valuemax={font.max}
        aria-valuenow={stepped}
        data-active={active || undefined}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setActive(true);
          fromPointer(e);
        }}
        onPointerMove={(e) => active && fromPointer(e)}
        onPointerUp={() => setActive(false)}
        onPointerCancel={() => setActive(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowRight") set(stepped + 100);
          if (e.key === "ArrowUp" || e.key === "ArrowLeft") set(stepped - 100);
        }}
      >
        <div className={s.track}>
          <motion.div className={s.fill} style={{ height: fillH }} />
        </div>
        <motion.div className={s.knobPos} style={{ y: knobY }}>
          <Squircle
            radius={4}
            width={20}
            height={20}
            border={{ width: 1.5, color: active ? "var(--accent-ink)" : "var(--line)" }}
            className={s.knob}
          />
        </motion.div>
      </div>
    </Tile>
  );
}
