"use client";

import { AnimatePresence, motion, useMotionValue, animate, type PanInfo } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { playlist } from "@/data/day";
import type { WidgetProps } from "../Grid";
import { Icon } from "../Icon";
import { fade, glide, spring, Swap } from "../motion";
import { Squircle } from "../Squircle";
import { Tile } from "../Tile";
import s from "./Music.module.css";

const SWIPE = 48; // px of drag needed to change track

export function Music({ delay }: WidgetProps) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [playing, setPlaying] = useState(true);
  const [position, setPosition] = useState(62); // seconds into the track
  const dragX = useMotionValue(0);
  const wheelLock = useRef(false);
  const track = playlist[index];

  const go = (d: 1 | -1) => {
    setDir(d);
    setIndex((i) => (i + d + playlist.length) % playlist.length);
    setPosition(0);
  };

  // Fake playback clock
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setPosition((p) => {
        if (p + 0.25 >= track.duration) {
          go(1);
          return 0;
        }
        return p + 0.25;
      });
    }, 250);
    return () => clearInterval(id);
  }, [playing, track.duration]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const swipe = info.offset.x + info.velocity.x * 0.15;
    if (swipe < -SWIPE) go(1);
    else if (swipe > SWIPE) go(-1);
    animate(dragX, 0, spring.release);
  };

  // Two-finger horizontal swipe on a trackpad
  const onWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaX) < Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12 || wheelLock.current) return;
    wheelLock.current = true;
    go(e.deltaX > 0 ? 1 : -1);
    setTimeout(() => (wheelLock.current = false), 650);
  };

  const progress = position / track.duration;

  return (
    <Tile
      delay={delay}
      label="Music player"
      bare
      tabIndex={0}
      onWheel={onWheel}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
        if (e.target === e.currentTarget && (e.key === " " || e.key === "Enter")) {
          e.preventDefault();
          setPlaying((p) => !p);
        }
      }}
    >
      <motion.div
        className={s.swipe}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.32}
        dragMomentum={false}
        style={{ x: dragX }}
        onDragEnd={onDragEnd}
        aria-hidden
      >
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={track.id}
            className={s.coverWrap}
            custom={dir}
            variants={{
              enter: (d: number) => ({ x: d * 220 }),
              center: { x: 0 },
              exit: (d: number) => ({ x: d * -220 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={glide}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={track.cover} alt="" className={s.cover} draggable={false} />
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <div className={s.shade} />

      <Squircle radius={10} className={s.chip} border={{ color: "#EEEEEF" }}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={playing ? "on" : "off"}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
          >
            {playing ? "Now playing" : "Paused"}
          </motion.span>
        </AnimatePresence>
      </Squircle>

      <div className={s.meta}>
        <div className={s.titles} aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.div
              key={track.id}
              custom={dir}
              variants={{
                enter: { opacity: 0 },
                center: { opacity: 1 },
                exit: { opacity: 0 },
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={fade}
            >
              <p className={s.title}>{track.title}</p>
              <p className={s.artist}>{track.artist}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <motion.button
          className={s.play}
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => setPlaying((p) => !p)}
        >
          <Squircle radius={8} width={34} height={34} className={s.playBg}>
            <Swap id={playing ? "pause" : "play"}>
              <Icon name={playing ? "pause" : "play"} size={24} color="#262626" />
            </Swap>
          </Squircle>
        </motion.button>
      </div>

      <div className={s.progress}>
        <motion.div
          className={s.progressFill}
          animate={{ scaleX: progress }}
          transition={position === 0 ? glide : { duration: 0.25, ease: "linear" }}
        />
      </div>
    </Tile>
  );
}
