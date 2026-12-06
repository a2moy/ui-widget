"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { huddle } from "@/data/day";
import type { WidgetProps } from "../Grid";
import { Icon } from "../Icon";
import { fade, glide, RollingText, Swap } from "../motion";
import { Squircle } from "../Squircle";
import { Tile, TileLabel } from "../Tile";
import s from "./Huddle.module.css";

const ME = { id: "me", name: "You", avatar: null as string | null };

export function Huddle({ delay }: WidgetProps) {
  const [joined, setJoined] = useState(false);
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [speaker, setSpeaker] = useState(0);

  const people = joined ? [...huddle.people, ME] : huddle.people;

  // Simulated conversation: the talker changes every 1.7s, like Bencho.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      setSpeaker((cur) => {
        const pool = people.map((_, i) => i).filter((i) => i !== cur && !(muted && people[i].id === "me"));
        return pool[Math.floor(Math.random() * pool.length)] ?? cur;
      });
      t = setTimeout(next, 1700);
    };
    t = setTimeout(next, 1700);
    return () => clearTimeout(t);
  }, [people.length, muted]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!joined) return;
    setSeconds(0);
    const id = setInterval(() => setSeconds((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [joined]);

  const join = () => {
    setJoined(true);
    setMuted(false);
    setSpeaker(huddle.people.length); // you're greeted with the ring
  };

  const leave = () => {
    setJoined(false);
    setSpeaker(0);
  };

  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <Tile delay={delay} label="Design huddle">
      <TileLabel
        title={huddle.title}
        value={
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={joined ? "live" : "time"}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
              style={{ display: "inline-flex", color: joined ? "var(--accent-ink)" : undefined }}
            >
              {joined ? <RollingText value={clock} /> : huddle.time}
            </motion.span>
          </AnimatePresence>
        }
      />
      <span className="sr-only" aria-live="polite">
        {joined ? "You joined the huddle" : "Not in the huddle"}
      </span>

      <div className={s.people}>
        <AnimatePresence initial={false} mode="popLayout">
          {people.map((p, i) => (
            <motion.div
              key={p.id}
              layout
              className={s.person}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: fade }}
              transition={{ layout: glide, opacity: fade }}
            >
              <div className={s.avatarWrap}>
                <Squircle radius={10} width={40} height={40} className={s.avatar}>
                  {p.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.avatar} alt="" width={40} height={40} />
                  ) : (
                    <span className={s.me} />
                  )}
                  {/* Bencho's talking overlay: dark veil + 4 breathing bars */}
                  <span className={s.talk} data-on={(speaker === i && !(p.id === "me" && muted)) || undefined} aria-hidden>
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                </Squircle>
              </div>
              <span className={`${s.name} mono`}>{p.name}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className={s.actions}>
        <AnimatePresence initial={false} mode="popLayout">
          {joined && (
            <motion.button
              key="mic"
              className={s.iconBtn}
              aria-label={muted ? "Unmute" : "Mute"}
              aria-pressed={muted}
              onClick={() => setMuted((m) => !m)}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: fade }}
              transition={{ layout: glide, opacity: fade }}
            >
              <Squircle radius={8} width={36} height={36} className={s.iconBg} data-muted={muted || undefined}>
                <Swap id={muted ? "off" : "on"}>
                  <Icon name={muted ? "micOff" : "mic"} size={16} />
                </Swap>
              </Squircle>
            </motion.button>
          )}
          {joined && (
            <motion.button
              key="more"
              className={s.iconBtn}
              aria-label="More"
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: fade }}
              transition={{ layout: glide, opacity: fade }}
            >
              <Squircle radius={8} width={36} height={36} className={s.iconBg}>
                <Icon name="moreHoriz" size={16} />
              </Squircle>
            </motion.button>
          )}
        </AnimatePresence>

        <motion.button
          layout
          className={s.primary}
          onClick={joined ? leave : join}
          animate={{ width: joined ? 100 : 180 }}
          transition={glide}
        >
          <Squircle
            radius={8}
            className={s.primaryBg}
            animate={{ backgroundColor: joined ? "#E5484D" : "#C6F432" }}
            transition={fade}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={joined ? "leave" : "join"}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
                style={{ color: joined ? "#FBFBFB" : "var(--on-accent)" }}
              >
                {joined ? "Leave" : "Join huddle"}
              </motion.span>
            </AnimatePresence>
          </Squircle>
        </motion.button>
      </div>
    </Tile>
  );
}
