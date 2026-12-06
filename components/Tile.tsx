"use client";

import { forwardRef, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { Squircle } from "./Squircle";
import styles from "./Tile.module.css";

export const TILE = 220;

type TileProps = HTMLAttributes<HTMLDivElement> & {
  /** Delay (ms) for the theme cascade, set by the grid. */
  delay: number;
  label: string;
  /** Photo tiles replace the gradient surface. */
  bare?: boolean;
  children: ReactNode;
};

/**
 * Shared tile shell: 220×220 squircle (r32, 60% smoothing), 1px border,
 * Figma surface gradient, and the per-tile theme transition delay.
 */
export const Tile = forwardRef<HTMLDivElement, TileProps>(function Tile(
  { delay, label, bare, children, className, style, ...rest },
  ref,
) {
  return (
    <div
      className={`${styles.cascade} ${className ?? ""}`}
      style={{ "--delay": `${delay}ms`, ...style } as CSSProperties}
    >
      <Squircle
        ref={ref}
        radius={32}
        width={TILE}
        height={TILE}
        border={{ color: "var(--tile-border)" }}
        className={`${styles.tile} ${bare ? styles.bare : ""}`}
        role="group"
        aria-label={label}
        {...(rest as object)}
      >
        {children}
      </Squircle>
    </div>
  );
});

/** "Today • Sun 6. Dec" style header, top-left of most tiles. */
export function TileLabel({ title, value }: { title: ReactNode; value?: ReactNode }) {
  return (
    <div className={styles.label}>
      <span className={styles.labelTitle}>{title}</span>
      {value != null && (
        <>
          <span className={styles.labelDotWrap}>
            <span className={styles.labelDot} />
          </span>
          <span className={styles.labelValue}>{value}</span>
        </>
      )}
    </div>
  );
}
