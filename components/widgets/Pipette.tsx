"use client";

import { animate, AnimatePresence, motion, useSpring } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { swatches as initialSwatches } from "@/data/day";
import type { WidgetProps } from "../Grid";
import { Icon } from "../Icon";
import { fade, glide, localPoint } from "../motion";
import { Squircle } from "../Squircle";
import { Tile } from "../Tile";
import s from "./Pipette.module.css";

// Photo box and image placement, straight from the Figma (image 4).
const BOX = { x: 2, y: 2, w: 216, h: 172 };
const IMG = { left: -2.0088, top: -129.894, w: 220, h: 320.677, natW: 320, natH: 480 };
const REST = { x: 150, y: 132 }; // so the swatch lands where the Figma has it
const MAX_SWATCHES = 5;

const hex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();

/** `from` is where a new swatch starts its flight, in tile coordinates. */
type Swatch = { id: number; color: string; from?: { x: number; y: number } };

export function Pipette({ delay }: WidgetProps) {
  const canvas = useRef<CanvasRenderingContext2D | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [color, setColor] = useState("#5F9259");
  const [list, setList] = useState<Swatch[]>(() => initialSwatches.map((c, i) => ({ id: i, color: c })));
  const [copied, setCopied] = useState<number | null>(null);
  const x = useSpring(REST.x, { stiffness: 700, damping: 53 });
  const y = useSpring(REST.y, { stiffness: 700, damping: 53 });

  /** Colour under a point given in tile coordinates. */
  const sample = (tx: number, ty: number) => {
    const ctx = canvas.current;
    if (!ctx) return color;
    const px = tx - BOX.x - IMG.left;
    const py = ty - BOX.y - IMG.top;
    const ix = Math.max(0, Math.min(IMG.natW - 1, Math.floor((px / IMG.w) * IMG.natW)));
    const iy = Math.max(0, Math.min(IMG.natH - 1, Math.floor((py / IMG.h) * IMG.natH)));
    const [r, g, b] = ctx.getImageData(ix, iy, 1, 1).data;
    return hex(r, g, b);
  };

  // Offscreen canvas with the photo, to read real pixels.
  useEffect(() => {
    const img = new Image();
    img.src = "/assets/pipette-photo.png";
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = IMG.natW;
      c.height = IMG.natH;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      canvas.current = ctx;
      setColor(sample(REST.x, REST.y));
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const move = (e: React.PointerEvent) => {
    const tile = box.current?.parentElement;
    if (!tile) return;
    const p = localPoint(e, tile);
    const cx = Math.max(BOX.x + 4, Math.min(BOX.x + BOX.w - 4, p.x));
    const cy = Math.max(BOX.y + 4, Math.min(BOX.y + BOX.h - 4, p.y));
    x.set(cx);
    y.set(cy);
    setColor(sample(cx, cy));
  };

  const add = (c: string, from: { x: number; y: number }) => {
    setList((l) => [...l, { id: Date.now(), color: c, from }].slice(-MAX_SWATCHES));
  };

  // A click drops the colour out of the picker's own swatch (offset 8, -34).
  const pick = () => {
    add(color, { x: x.get() + 8, y: y.get() - 34 });
  };

  const addRandom = () => {
    const rx = BOX.x + 10 + Math.random() * (BOX.w - 20);
    const ry = BOX.y + 10 + Math.random() * (BOX.h - 20);
    add(sample(rx, ry), { x: rx - 12, y: ry - 12 });
  };

  const copy = (sw: Swatch) => {
    navigator.clipboard?.writeText(sw.color).catch(() => {});
    setCopied(sw.id);
    setTimeout(() => setCopied((c) => (c === sw.id ? null : c)), 1200);
  };

  return (
    <Tile delay={delay} label="Colour picker">
      <div
        ref={box}
        className={s.photoHit}
        onPointerEnter={move}
        onPointerMove={move}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onClick={pick}
        role="button"
        tabIndex={0}
        aria-label={`Pick colour ${color}`}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && pick()}
      >
        <Squircle radius={30} width={BOX.w} height={BOX.h} className={s.photo}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/pipette-photo.png"
            alt=""
            draggable={false}
            style={{ left: IMG.left, top: IMG.top, width: IMG.w, height: IMG.h }}
          />
        </Squircle>
      </div>

      {/* Indicator: swatch + hex chip following the pointer */}
      <motion.div className={s.indicator} style={{ x, y }} aria-hidden>
        <motion.div
          className={s.pick}
          initial={false}
        >
          <Squircle
            radius={4}
            width={24}
            height={24}
            border={{ color: "#FBFBFB" }}
            style={{ background: color }}
          />
        </motion.div>
        <Squircle radius={4} className={s.hex}>
          <span className="mono">{color}</span>
        </Squircle>
      </motion.div>

      <div className={s.row}>
        <AnimatePresence initial={false} mode="popLayout">
          {list.map((sw) => (
            <SwatchButton key={sw.id} sw={sw} copied={copied === sw.id} onCopy={() => copy(sw)} />
          ))}
          <motion.button
            key="add"
            layout
            className={s.add}
            aria-label="Add a random colour from the photo"
            onClick={addRandom}
            transition={glide}
          >
            <Squircle radius={4} width={24} height={24} border={{ color: "var(--line)" }} className={s.addBg}>
              <span className={s.addIcon}>
                <Icon name="add" size={16} />
              </span>
            </Squircle>
          </motion.button>
        </AnimatePresence>
      </div>
      <span className="sr-only" aria-live="polite">
        {copied != null ? "Copied" : ""}
      </span>
    </Tile>
  );
}

/**
 * A saved colour. A new one flies from where it was picked (the picker's
 * swatch, or the sampled spot) into its slot, then settles; the row slides
 * along with the same timing.
 */
function SwatchButton({ sw, copied, onCopy }: { sw: Swatch; copied: boolean; onCopy: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const flew = useRef(false);

  useLayoutEffect(() => {
    const el = ref.current;
    const row = el?.offsetParent as HTMLElement | null;
    if (!el || !row || !sw.from || flew.current) return;
    flew.current = true;
    const dx = sw.from.x - (row.offsetLeft + el.offsetLeft);
    const dy = sw.from.y - (row.offsetTop + el.offsetTop);
    animate(el, { x: [dx, 0], y: [dy, 0], opacity: [1, 1] }, glide);
  }, [sw.from]);

  return (
    <motion.button
      ref={ref}
      layout="position"
      className={s.swatch}
      aria-label={`Copy ${sw.color}`}
      onClick={onCopy}
      initial={sw.from ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: fade }}
      transition={{ layout: glide, opacity: fade }}
    >
      <Squircle radius={4} width={24} height={24} style={{ background: sw.color }} />
      <AnimatePresence>
        {copied && (
          <motion.span
            className={s.copied}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
          >
            <Squircle radius={4} className={s.copiedBg}>
              <span className="mono">Copied</span>
            </Squircle>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
