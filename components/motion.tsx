"use client";

import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties } from "react";

/*
 * Motion language: sharp and smooth, with a clear stop.
 * - Fades, swaps and state changes are ease-out tweens: they land exactly
 *   on time and never overshoot.
 * - Things that travel (layout, stacks) use one near-critical spring, the
 *   same one Bencho's toast stack uses: it settles without wobbling.
 * - No staggers longer than a breath, no bounce.
 */
export const ease = {
  out: [0.22, 1, 0.36, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
  in: [0.4, 0, 1, 1] as const,
};

export const tween = {
  fast: { duration: 0.16, ease: ease.out },
  base: { duration: 0.24, ease: ease.out },
  slow: { duration: 0.4, ease: ease.out },
  exit: { duration: 0.18, ease: ease.in },
} as const;

/** Movement: Bencho's toast-stack spring (stiffness 380, damping 34). */
export const glide = { type: "spring", stiffness: 380, damping: 34, mass: 1 } as const;
/** Movement that must not overshoot at all (critically damped). */
export const settle = { type: "spring", stiffness: 420, damping: 42, mass: 1 } as const;

/**
 * Named presets used across widgets. All of them stop cleanly: tweens for
 * state changes, a critically damped spring only where a drag hands over
 * its velocity.
 */
export const spring = {
  snappy: tween.base,
  bouncy: tween.base,
  soft: tween.slow,
  layout: glide,
  release: settle,
} as const;

/** Content crossfade, the toast stack's 0.22s opacity. */
export const fade = { duration: 0.22, ease: "easeOut" } as const;

/** Pointer position in the element's own (unscaled) coordinates. */
export function localPoint(e: { clientX: number; clientY: number }, el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const sx = el.offsetWidth / r.width || 1;
  const sy = el.offsetHeight / r.height || 1;
  return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
}

/**
 * Changing text (timers, counts). Plain text with tabular digits: numbers
 * that tick every second should not animate.
 */
export function RollingText({ value, className, style }: { value: string; direction?: 1 | -1; className?: string; style?: CSSProperties }) {
  return (
    <span className={className} style={{ fontVariantNumeric: "tabular-nums", ...style }}>
      {value}
    </span>
  );
}

/** Crossfade between two contents (icons, labels). Opacity only. */
export function Swap({ id, children, style }: { id: string; children: React.ReactNode; style?: CSSProperties }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={id}
        style={{ display: "grid", placeItems: "center", ...style }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={fade}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}
