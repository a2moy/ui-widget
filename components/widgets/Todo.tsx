"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { todoPool, todos as initial } from "@/data/day";
import type { WidgetProps } from "../Grid";
import { Icon } from "../Icon";
import { fade, glide } from "../motion";
import { Squircle } from "../Squircle";
import { Tile, TileLabel } from "../Tile";
import s from "./Todo.module.css";

type Task = { id: string; text: string; done: boolean };
const VISIBLE = 3;

function today() {
  const d = new Date();
  const day = d.toLocaleDateString("en-GB", { weekday: "short" });
  const month = d.toLocaleDateString("en-GB", { month: "short" });
  return `${day} ${d.getDate()}. ${month}`;
}

export function Todo({ delay }: WidgetProps) {
  const [tasks, setTasks] = useState<Task[]>(initial);
  // The visitor's own date, set on the client (the page is static, so the
  // server can't know it). It rolls over by itself at local midnight.
  const [date, setDate] = useState("");
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      setDate(today());
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      t = setTimeout(tick, midnight.getTime() - now.getTime() + 50);
    };
    tick();
    return () => clearTimeout(t);
  }, []);

  const visible = tasks.slice(-VISIBLE);
  const done = tasks.filter((t) => t.done).length;

  const toggle = (id: string) =>
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));

  const add = () =>
    setTasks((ts) => {
      const used = new Set(ts.map((t) => t.text));
      const pool = todoPool.filter((p) => !used.has(p));
      const text = (pool.length ? pool : todoPool)[Math.floor(Math.random() * (pool.length || todoPool.length))];
      return [...ts, { id: `t${Date.now()}`, text, done: false }];
    });

  return (
    <Tile delay={delay} label="To-do list">
      <TileLabel title="Today" value={date} />
      <span className="sr-only" aria-live="polite">
        {done} of {tasks.length} done
      </span>

      <ul className={s.list}>
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map((t) => (
            <motion.li
              key={t.id}
              layout
              className={s.row}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: fade }}
              transition={{ default: glide, opacity: fade }}
            >
              <button
                className={s.item}
                data-done={t.done || undefined}
                onClick={() => toggle(t.id)}
                aria-pressed={t.done}
              >
                <Squircle
                  radius={4}
                  width={16}
                  height={16}
                  border={{ color: "var(--box-border)" }}
                  className={s.box}
                >
                  {/* Checked: the whole box fills, with a check on top */}
                  <motion.span
                    className={s.fill}
                    initial={false}
                    animate={{ opacity: t.done ? 1 : 0 }}
                    transition={fade}
                  >
                    <Icon name="check" size={12} />
                  </motion.span>
                </Squircle>
                <span className={s.text}>
                  {t.text}
                  <motion.span
                    className={s.strike}
                    initial={false}
                    animate={{ scaleX: t.done ? 1 : 0 }}
                    transition={fade}
                  />
                </span>
              </button>
            </motion.li>
          ))}
          <motion.li key="add" layout className={s.row} transition={glide}>
            <motion.button className={s.add} onClick={add}>
              <span className={s.addIcon}>
                <Icon name="add" size={16} />
              </span>
              Add item
            </motion.button>
          </motion.li>
        </AnimatePresence>
      </ul>
    </Tile>
  );
}
