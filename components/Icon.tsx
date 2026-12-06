import type { CSSProperties } from "react";
import { iconPaths, type IconName } from "./iconPaths";

export type { IconName };

/** Material Symbols Rounded (filled). Colour follows `currentColor` by default. */
export function Icon({
  name,
  size,
  color = "currentColor",
  style,
}: {
  name: IconName;
  size: number;
  color?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 -960 960 960"
      style={{ display: "block", flexShrink: 0, fill: color, ...style }}
    >
      {iconPaths[name].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
