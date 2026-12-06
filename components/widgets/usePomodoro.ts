"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pomodoro } from "@/data/day";

/** One session lasts an hour on the dial: each tick is one minute. */
export const SESSION_SECONDS = 60 * 60;

const randomStart = () => {
  const { minMinutes, maxMinutes } = pomodoro;
  return Math.round((minMinutes + Math.random() * (maxMinutes - minMinutes)) * 60);
};

/**
 * Timer logic, independent of the display. Starts at a random remaining time
 * (25–60 min) on every load, counts down in real time.
 */
export function usePomodoro() {
  const [remaining, setRemaining] = useState<number | null>(null);
  const [running, setRunning] = useState(true);
  const [session, setSession] = useState(pomodoro.session);
  const endAt = useRef(0);

  // Random start only on the client, so server and client markup agree.
  useEffect(() => {
    const r = randomStart();
    endAt.current = Date.now() + r * 1000;
    setRemaining(r);
  }, []);

  useEffect(() => {
    if (!running || remaining == null) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((endAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) setRunning(false);
    }, 250);
    return () => clearInterval(id);
  }, [running, remaining == null]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = useCallback(() => {
    setRunning((r) => {
      if (!r && remaining != null) endAt.current = Date.now() + remaining * 1000;
      return !r;
    });
  }, [remaining]);

  const reset = useCallback(() => {
    const r = randomStart();
    endAt.current = Date.now() + r * 1000;
    setRemaining(r);
    setRunning(true);
    setSession((s) => (s % pomodoro.sessions) + 1);
  }, []);

  const elapsed = remaining == null ? 0 : SESSION_SECONDS - remaining;
  return {
    ready: remaining != null,
    remaining: remaining ?? 0,
    elapsed,
    progress: elapsed / SESSION_SECONDS,
    running,
    session,
    sessions: pomodoro.sessions,
    toggle,
    reset,
  };
}

export const formatClock = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
