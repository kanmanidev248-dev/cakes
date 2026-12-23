"use client";

import { useEffect, useState } from "react";

// Flip cards on touch screens, behaving like hover on desktop:
// only one card is turned over at a time, and it turns back as soon as
// the visitor taps or starts scrolling anywhere outside that card.
export function useSingleFlip() {
  const [flippedId, setFlippedId] = useState(null);

  useEffect(() => {
    if (flippedId == null) return undefined;
    const closeIfOutside = (e) => {
      const card = e.target instanceof Element ? e.target.closest("[data-flip-id]") : null;
      if (!card || card.getAttribute("data-flip-id") !== String(flippedId)) {
        setFlippedId(null);
      }
    };
    document.addEventListener("pointerdown", closeIfOutside);
    return () => document.removeEventListener("pointerdown", closeIfOutside);
  }, [flippedId]);

  return {
    isFlipped: (id) => flippedId === id,
    toggleFlip: (id) => setFlippedId((prev) => (prev === id ? null : id)),
  };
}
