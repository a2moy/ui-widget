"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { comments as seed, project } from "@/data/day";
import type { WidgetProps } from "../Grid";
import { Icon } from "../Icon";
import { glide } from "../motion";
import { Squircle } from "../Squircle";
import { Tile, TileLabel } from "../Tile";
import s from "./Comments.module.css";

type Comment = (typeof seed)[number] & { frame: string; key: number };

const randomFrame = () => `Frame ${10000 + Math.floor(Math.random() * 89999)}`;

/*
 * Bencho's toast stack: every toast sits at the same spot and moves only by
 * transform (y + scale from the top edge), on one spring, with no stagger.
 * Dismiss slides the toast out to the right and the rest close up. Once the
 * inbox is empty, a new batch arrives after a few seconds.
 */
const H = 44;
const GAP = 8;
const PEEK = 6;
const EXIT = { duration: 0.22, ease: [0.4, 0, 1, 1] as const };
const REFILL_MS = 4000;

let round = 0;
const batch = (): Comment[] => {
  round++;
  return seed.map((c, i) => ({ ...c, frame: randomFrame(), key: round * 10 + i }));
};

export function Comments({ delay }: WidgetProps) {
  const [items, setItems] = useState<Comment[]>(() =>
    seed.map((c, i) => ({ ...c, frame: "Frame 13454", key: i })),
  );
  const [open, setOpen] = useState(false);

  // Random frame names on the client only (same keys: nothing re-enters).
  useEffect(() => setItems((l) => l.map((c) => ({ ...c, frame: randomFrame() }))), []);

  // Inbox zero → a new batch after a while.
  useEffect(() => {
    if (items.length) return;
    const id = setTimeout(() => setItems(batch()), REFILL_MS);
    return () => clearTimeout(id);
  }, [items.length]);

  const dismiss = (key: number) => setItems((l) => l.filter((c) => c.key !== key));

  return (
    <Tile
      delay={delay}
      label="Figma comments"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
      onClick={(e) => {
        if ((e.nativeEvent as PointerEvent).pointerType !== "mouse") setOpen((o) => !o);
      }}
      onFocus={() => setOpen(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <TileLabel
        title={project}
        value={items.length ? `${items.length} new ${items.length === 1 ? "comment" : "comments"}` : "All caught up"}
      />

      <AnimatePresence initial={false}>
        {items.map((c, d) => {
          const n = items.length;
          const front = d === 0;
          const shown = open || front;
          const y = open ? -d * (H + GAP) : -Math.min(d, 2) * PEEK;
          const scale = open ? 1 : 1 - Math.min(d, 2) * 0.05;
          return (
            <motion.div
              key={c.key}
              className={s.toast}
              style={{ zIndex: n - d, transformOrigin: "50% 0" }}
              initial={{ opacity: 0, y: y + 24, scale }}
              animate={{ opacity: open || d < 3 ? 1 : 0, y, scale, x: 0 }}
              exit={{ opacity: 0, x: 60, transition: EXIT }}
              transition={glide}
            >
              <Squircle
                radius={12}
                border={{ color: "var(--soft-border)" }}
                className={s.toastBg}
                data-shown={shown || undefined}
              >
                <div className={s.content} data-shown={shown || undefined}>
                  <Squircle radius={4} width={28} height={28} className={s.avatar}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.avatar} alt="" width={28} height={28} />
                  </Squircle>
                  <p className={s.text}>{c.text}</p>
                  <p className={s.frame}>{c.frame}</p>
                  <button
                    className={s.close}
                    aria-label={`Dismiss comment from ${c.author}`}
                    tabIndex={shown ? 0 : -1}
                    onClick={(e) => {
                      e.stopPropagation();
                      dismiss(c.key);
                    }}
                  >
                    <Icon name="close" size={12} />
                  </button>
                </div>
              </Squircle>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </Tile>
  );
}
