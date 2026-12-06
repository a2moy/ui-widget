"use client";

import { motion, useSpring, useTransform } from "motion/react";
import { useMemo, useState } from "react";
import type { WidgetProps } from "../Grid";
import { Icon } from "../Icon";
import { localPoint, Swap } from "../motion";
import { Squircle } from "../Squircle";
import { Tile } from "../Tile";
import { useTheme } from "../theme";
import { contrast, hexToRgb, hsvToRgb, rgbToHsv, thresholdV, toHex, type RGB } from "./wcag";
import s from "./Contrast.module.css";

const W = 216;
const H = 172;
const ACCENT = rgbToHsv(hexToRgb("#C6F432"));
const HUE = ACCENT.h;
// The reference is the tile surface (top colour of its gradient), per theme.
const SURFACE: Record<string, RGB> = { light: hexToRgb("#FDFDFD"), dark: hexToRgb("#19191A") };
const INSET = 8; // keep the knob inside the rounded field

export function Contrast({ delay }: WidgetProps) {
  const { theme } = useTheme();
  const bg = SURFACE[theme];
  const [sv, setSv] = useState({ s: ACCENT.s, v: ACCENT.v });
  const [dragging, setDragging] = useState(false);

  // Values map to the full field (x = s·W, y = (1 − v)·H), same as the curve.
  // The knob is only clamped visually so it never leaves the rounded field.
  const kx = useSpring(ACCENT.s * W, { stiffness: 900, damping: 55 });
  const ky = useSpring((1 - ACCENT.v) * H, { stiffness: 900, damping: 55 });
  const knobX = useTransform(kx, (v) => Math.max(INSET, Math.min(W - INSET, v)) - 8);
  const knobY = useTransform(ky, (v) => Math.max(INSET, Math.min(H - INSET, v)) - 8);

  // AA boundary: for each saturation, bisect the brightness where ratio = 4.5.
  const { curve, fail } = useMemo(() => {
    const pts: [number, number][] = [];
    const STEPS = 72;
    for (let i = 0; i <= STEPS; i++) {
      const sat = i / STEPS;
      const v = thresholdV(HUE, sat, bg, 4.5);
      if (v == null) continue;
      pts.push([sat * W, (1 - v) * H]);
    }
    if (!pts.length) return { curve: "", fail: "" };
    const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
    const darkBg = theme === "dark";
    // Light surface: bright colours fail (above). Dark surface: dark ones fail (below).
    const edge = darkBg ? H : 0;
    const area = `${line} L${W} ${edge} L0 ${edge} Z`;
    return { curve: line, fail: area };
  }, [bg, theme]);

  const rgb = hsvToRgb(HUE, sv.s, sv.v);
  const ratio = contrast(rgb, bg);
  const level = ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : "fail";

  const pick = (e: React.PointerEvent) => {
    const field = e.currentTarget as HTMLElement;
    const p = localPoint(e, field);
    const x = Math.max(0, Math.min(W, p.x));
    const y = Math.max(0, Math.min(H, p.y));
    kx.set(x);
    ky.set(y);
    setSv({ s: x / W, v: 1 - y / H });
  };

  return (
    <Tile delay={delay} label="Contrast checker">
      <div
        className={s.field}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          pick(e);
        }}
        onPointerMove={(e) => dragging && pick(e)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        role="slider"
        tabIndex={0}
        aria-label="Saturation and brightness"
        aria-valuemin={1}
        aria-valuemax={21}
        aria-valuenow={Number(ratio.toFixed(2))}
        aria-valuetext={`${toHex(rgb)}, contrast ${ratio.toFixed(2)} to 1`}
        onKeyDown={(e) => {
          const d = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key];
          if (!d) return;
          e.preventDefault();
          const ns = Math.min(1, Math.max(0, sv.s + d[0]));
          const nv = Math.min(1, Math.max(0, sv.v + d[1]));
          setSv({ s: ns, v: nv });
          kx.set(ns * W);
          ky.set((1 - nv) * H);
        }}
      >
        <Squircle radius={30} width={W} height={H} className={s.gradient} style={{ ["--hue" as string]: HUE }}>
          <svg width={W} height={H} className={s.overlay} aria-hidden>
            <defs>
              <pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse">
                <rect x="2" y="2" width="1.6" height="1.6" rx="0.5" fill="#FFFFFF" fillOpacity="0.55" />
              </pattern>
            </defs>
            {/* Re-keyed per theme: the boundary is recomputed and fades in */}
            <motion.g key={theme} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: delay / 1000 }}>
              <path d={fail} fill="url(#dots)" />
              <path d={curve} fill="none" stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={1.25} />
            </motion.g>
          </svg>
        </Squircle>

        <motion.div className={s.knob} style={{ x: knobX, y: knobY }}>
          <Squircle
            radius={5}
            width={16}
            height={16}
            border={{ width: 2.5, color: "#FBFBFB" }}
            style={{ background: toHex(rgb) }}
          />
        </motion.div>
      </div>

      <Squircle radius={4} width={24} height={24} className={s.swatch} style={{ background: toHex(rgb) }} />
      <p className={s.ratio} aria-live="polite">
        <span className="tnum">{ratio.toFixed(2)}</span>
        <span className={s.ratioOf}>&nbsp;: 1</span>
      </p>
      <div className={s.badge} data-level={level}>
        <Swap id={level === "fail" ? "block" : "check"}>
          <Icon
            name={level === "fail" ? "block" : "checkCircle"}
            size={16}
            color="var(--text-3)"
          />
        </Swap>
        <span>{level === "AAA" ? "AAA" : "AA"}</span>
      </div>
    </Tile>
  );
}
