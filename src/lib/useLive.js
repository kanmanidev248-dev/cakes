"use client";

import { useEffect, useRef } from "react";

// Keeps a page's data current without reloading it: runs `check` every
// `every` milliseconds while the tab is on screen, and straight away when the
// visitor comes back to the tab or window. Nothing runs while the tab is
// hidden, so an open tab in the background costs nothing.
export function useLive(check, every = 30000, enabled = true) {
  const latest = useRef(check);
  latest.current = check;

  useEffect(() => {
    if (!enabled) return undefined;
    let last = Date.now();
    let running = false;
    const run = async () => {
      if (running || document.visibilityState !== "visible") return;
      running = true;
      last = Date.now();
      try {
        await latest.current();
      } finally {
        running = false;
      }
    };
    const timer = setInterval(run, every);
    // Coming back to the tab: check now, unless one ran in the last second (the browser sends both "focus" and "visible")
    const back = () => {
      if (document.visibilityState === "visible" && Date.now() - last > 1000) run();
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
    };
  }, [every, enabled]);
}
