// WCAG 2.x contrast maths + HSV helpers. Pure functions, no UI.

export type RGB = [number, number, number];

export function hsvToRgb(h: number, s: number, v: number): RGB {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5) * 255, f(3) * 255, f(1) * 255];
}

export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHsv([r, g, b]: RGB) {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
  let h = 0;
  if (d) {
    if (max === R) h = ((G - B) / d) % 6;
    else if (max === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

/** Relative luminance: linearised sRGB, L = 0.2126 R + 0.7152 G + 0.0722 B */
export function luminance([r, g, b]: RGB) {
  const lin = (c: number) => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** (L1 + 0.05) / (L2 + 0.05), L1 the lighter */
export function contrast(a: RGB, b: RGB) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * For a hue and saturation, the brightness v at which hsv(h, s, v) has exactly
 * `ratio` contrast against `bg`. Luminance grows with v, so bisection works.
 * Returns null when no v in [0, 1] reaches the ratio.
 */
export function thresholdV(h: number, s: number, bg: RGB, ratio = 4.5): number | null {
  const lbg = luminance(bg);
  const darkBg = lbg < 0.18;
  // target luminance for the colour
  const target = darkBg ? ratio * (lbg + 0.05) - 0.05 : (lbg + 0.05) / ratio - 0.05;
  if (target < 0 || target > 1) return null;
  let lo = 0, hi = 1;
  if (luminance(hsvToRgb(h, s, 1)) < target) return null;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (luminance(hsvToRgb(h, s, mid)) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export const toHex = ([r, g, b]: RGB) =>
  "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
