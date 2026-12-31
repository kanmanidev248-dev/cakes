"use client";

import { useState } from "react";

// The shop's login boxes must start empty. A browser's password manager
// fills any login form on the same address with a saved login, so on a
// computer where the admin login was saved it filled the customer login with
// the admin's details. Browsers never fill a read-only box, so the boxes stay
// read-only until the customer taps, clicks or tabs into the form; from then
// on they work as usual (the browser can still offer saved logins in its
// list, but fills nothing by itself).
//
// Use: const entry = useTypedEntry();
//      <form {...entry.form}> ... <input readOnly={entry.locked} ... />
export function useTypedEntry() {
  const [locked, setLocked] = useState(true);
  const unlock = () => setLocked(false);
  return {
    locked,
    // pointerdown comes before focus, so a phone's keyboard opens on the first tap
    form: { onPointerDownCapture: unlock, onFocusCapture: unlock, onTouchStartCapture: unlock },
  };
}
