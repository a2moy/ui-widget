"use client";

import { getSvgPath } from "figma-squircle";
import { motion, type HTMLMotionProps } from "motion/react";
import { forwardRef, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Figma "corner smoothing" used across the whole design (iOS-like). */
export const SMOOTHING = 0.6;

const cache = new Map<string, string>();

/** SVG path of a Figma-style squircle, memoised by size. */
export function squirclePath(width: number, height: number, radius: number, smoothing = SMOOTHING) {
  const key = `${width}|${height}|${radius}|${smoothing}`;
  let path = cache.get(key);
  if (!path) {
    path = getSvgPath({
      width,
      height,
      cornerRadius: Math.min(radius, width / 2, height / 2),
      cornerSmoothing: smoothing,
    });
    cache.set(key, path);
  }
  return path;
}

/** `clip-path` value for a fixed-size squircle. */
export function squircleClip(width: number, height: number, radius: number) {
  return `path('${squirclePath(width, height, radius)}')`;
}

type Border = { width?: number; color: string };

type SquircleProps = Omit<HTMLMotionProps<"div">, "children"> & {
  radius: number;
  /** Pass the size when it is fixed: the path is computed once, no observer. */
  width?: number;
  height?: number;
  border?: Border;
  children?: ReactNode;
};

/**
 * A div clipped to a smoothed squircle. Borders are drawn as an SVG stroke on
 * the same path so they follow the curve (a CSS border would be clipped).
 */
export const Squircle = forwardRef<HTMLDivElement, SquircleProps>(function Squircle(
  { radius, width, height, border, style, className, children, ...rest },
  forwarded,
) {
  const local = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(
    width != null && height != null ? { w: width, h: height } : null,
  );
  const fixed = width != null && height != null;

  useLayoutEffect(() => {
    if (fixed) {
      setSize({ w: width!, h: height! });
      return;
    }
    const el = local.current;
    if (!el) return;
    const measure = () => {
      // offsetWidth ignores transforms, so springs/scales don't thrash this.
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fixed, width, height]);

  const bw = border?.width ?? 1;
  const ok = size != null && size.w > bw * 2 && size.h > bw * 2;

  return (
    <motion.div
      ref={(el) => {
        local.current = el;
        if (typeof forwarded === "function") forwarded(el);
        else if (forwarded) forwarded.current = el;
      }}
      className={className ? `sq ${className}` : "sq"}
      style={{
        width,
        height,
        borderRadius: radius, // fallback until measured
        clipPath: ok ? `path('${squirclePath(size!.w, size!.h, radius)}')` : undefined,
        ...style,
      }}
      {...rest}
    >
      {children}
      {border && ok && (
        <svg
          aria-hidden
          width={size!.w}
          height={size!.h}
          style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "visible" }}
        >
          <path
            d={squirclePath(size!.w - bw, size!.h - bw, Math.max(0, radius - bw / 2))}
            transform={`translate(${bw / 2} ${bw / 2})`}
            fill="none"
            strokeWidth={bw}
            style={{ stroke: border.color, transition: "stroke 200ms" }}
          />
        </svg>
      )}
    </motion.div>
  );
});
