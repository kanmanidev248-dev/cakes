"use client";

import { useRouter } from "next/navigation";
import { useLive } from "../lib/useLive";

// Redraws a server-made page every `every` milliseconds while it is on
// screen (and on coming back to the tab), e.g. an order page whose status
// the shop changes. Shows nothing.
export default function LiveRefresh({ every = 30000 }) {
  const router = useRouter();
  useLive(() => router.refresh(), every);
  return null;
}
